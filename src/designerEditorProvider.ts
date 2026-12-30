// designerEditorProvider.ts implements the visual drag-and-drop designer:
// a CustomTextEditorProvider for `*-designer.go` files. It renders a
// WinForms-designer-like canvas in a webview (media/designer.js +
// media/designer.css) and talks to the Go side exclusively through
// goTool.ts (GoFormsTool). This file owns no Go-parsing logic of its own -
// it is purely: load model -> send to webview -> receive user actions ->
// call GoFormsTool -> send fresh model back.
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { GoFormsTool, FormModel, ControlDesc, EditPlan, EnsureHandlerResult } from './goTool';
import { LayoutSession } from './layoutSession';
import { FormHistory } from './history';
import { chooseLanguage, language, tr } from './i18n';

/** Messages sent FROM the webview TO this provider. */
type InboundMessage =
	| { type: 'ready' }
	| { type: 'favorite'; control: string; pinned: boolean }
	| { type: 'documentation'; topic: string }
	| { type: 'language'; language: 'ru' | 'en' }
	| { type: 'openSource'; line?: number }
	| { type: 'command'; name: 'run' | 'build' | 'debug' | 'browser' | 'setup' | 'prepare' | 'newForm' }
	// `handlers` names stub methods the ops are about to reference (a
	// ToolStrip button's click, say, which is written straight into the add
	// call rather than through setEvent). They are created first, so the file
	// never spends a moment referencing a method that doesn't exist.
	| { type: 'apply'; request?: number; group?: string; ops: import('./goTool').Op[]; handlers?: { method: string; paramType: string }[] }
	// reveal opens the handler once it is wired - what a double-click on a
	// control does.
	| { type: 'wireEvent'; id: string; event: string; handler: string; paramType?: string; reveal?: boolean }
	// The clipboard: a copy is the copied controls' whole model, kept here so
	// it outlives the webview and pastes into another form.
	| { type: 'copy'; data: unknown }
	| { type: 'paste' }
	| { type: 'viewCode' }
	| { type: 'rescanToolbox' }
	// A picture for an image property: the extension asks for the file,
	// copies it into the form's folder and sets the property.
	| { type: 'pickImage'; id: string; prop: string }
	// "Columns from a type": the extension asks which struct.
	| { type: 'pickDataType'; id: string }
	| { type: 'setStartup' }
	| { type: 'undo' }
	| { type: 'redo' }
	| { type: 'gotoHandler'; id: string; event: string; handler: string };

/** Messages sent FROM this provider TO the webview. */
type OutboundMessage =
	| { type: 'init'; favorites: string[]; model: FormModel; catalog: Record<string, ControlDesc>; categories: string[] }
	| { type: 'model'; model: FormModel }
	| { type: 'error'; message: string }
	| { type: 'info'; message: string }
	| { type: 'parseError'; message: string }
	| { type: 'handlerWired'; result: import('./goTool').EnsureHandlerResult; model: FormModel }
	| { type: 'pasteData'; data: unknown; sameForm: boolean }
	| { type: 'dataType'; id: string; fields: { name: string; type: string }[] }
	// Where the form's folder is served to the webview, so a picture can be
	// drawn on the canvas.
	| { type: 'resourceBase'; uri: string };

/**
 * What Ctrl+C put on the designer's clipboard, and which form it came from.
 * Module-level, so every open designer shares it: a control copied in one
 * form pastes into another. A paste into a different form drops the event
 * wirings - the handlers they name live in the form they were copied from.
 */
let designerClipboard: { data: unknown; source: string } | undefined;

/** Preferences belong to the VS Code workspace, not a particular form.
 * Store a delta from the requesting view so other open forms never lose
 * an unrelated pin. This state never goes into the generated project. */
class Favorites {
	private readonly key = 'goforms.favoriteControls';
	private readonly changed = new vscode.EventEmitter<string[]>();
	readonly onChange = this.changed.event;
	private readonly names: Set<string>;

	constructor(private readonly state: vscode.Memento) {
		this.names = new Set(state.get<string[]>(this.key, []));
	}

	get all(): string[] { return [...this.names]; }

	async set(control: string, pinned: boolean): Promise<void> {
		if (typeof control !== 'string' || control.length > 512 || !control || typeof pinned !== 'boolean') return;
		if (this.names.has(control) === pinned) return;
		if (pinned) this.names.add(control);
		else this.names.delete(control);
		const values = this.all;
		this.changed.fire(values);
		await this.state.update(this.key, values);
	}

	dispose(): void { this.changed.dispose(); }
}

class DesignerDocumentSession {
	private lastModel: FormModel | undefined;
	private readonly layout: LayoutSession;
	private closed = false;
	// Compare VS Code's file watcher events against our exact last write.
	private lastWrittenText: string | undefined;

	constructor(
		private readonly tool: GoFormsTool,
		private readonly document: vscode.TextDocument,
		private readonly webviewPanel: vscode.WebviewPanel,
		private readonly favorites: Favorites
	) {
		this.layout = new LayoutSession(tool, document.uri.fsPath);
	}

	dispose(): void {
		this.closed = true;
		// Finish any edits already accepted before the tab was closed.
		if (!this.busy) this.layout.dispose();
	}

	// Never run two writers against the same source. Only consecutive absolute
	// positions from the same key repeat can replace each other in the queue.
	private readonly queue: InboundMessage[] = [];
	private busy = false;
	private request?: number;
	private readonly history = new FormHistory(file =>
		vscode.workspace.textDocuments.some(doc =>
			doc.isDirty && doc.uri.scheme === 'file' && path.relative(file, doc.uri.fsPath) === ''));

	enqueue(message: InboundMessage): void {
		if (this.closed) return;
		const last = this.queue.at(-1);
		if (message.type === 'ready' && last?.type === 'ready') return;
		if (message.type === 'apply' && message.group && last?.type === 'apply' &&
			last.group === message.group && !message.handlers && !last.handlers &&
			last.ops.length === message.ops.length && last.ops.every((op, i) =>
				op.op === 'setBounds' && message.ops[i].op === 'setBounds' && op.id === message.ops[i].id)) {
			this.queue[this.queue.length - 1] = message;
		} else {
			this.queue.push(message);
		}
		if (!this.busy) void this.drain();
	}

	private async drain(): Promise<void> {
		this.busy = true;
		try {
			while (this.queue.length) {
				const message = this.queue.shift()!;
				this.request = message.type === 'apply' ? message.request : undefined;
				try {
					await this.handleMessage(message);
				} catch (error) {
					this.post({ type: 'error', message: describeError(error) });
				} finally {
					this.request = undefined;
				}
			}
		} finally {
			this.busy = false;
			if (this.closed) this.layout.dispose();
		}
	}

	private post(message: OutboundMessage): void {
		if (this.closed) {
			if (message.type === 'error') void vscode.window.showErrorMessage(message.message);
			return;
		}
		void this.webviewPanel.webview.postMessage({ ...message, ...this.history.state, request: this.request });
	}

	/** True when a document change is just this session's own write echoing
	 * back through the file watcher. */
	isSelfWrite(text: string): boolean {
		return this.lastWrittenText !== undefined && text === this.lastWrittenText;
	}

	/** Records the on-disk state after anything this session wrote. */
	private noteWritten(filePath: string): void {
		try {
			this.lastWrittenText = fs.readFileSync(filePath, 'utf8');
		} catch {
			// If it can't be read back, fall through to treating the next
			// change as external - a redundant refresh beats a stale guard.
			this.lastWrittenText = undefined;
		}
	}

	async sendInit(): Promise<void> {
		this.post({
			type: 'resourceBase',
			uri: this.webviewPanel.webview.asWebviewUri(vscode.Uri.file(path.dirname(this.document.uri.fsPath))).toString(),
		});
		try {
			const { model, catalog, categories, source } = await this.layout.open();
			this.lastModel = model;
			this.lastWrittenText = source;
			this.post({ type: 'init', model, catalog, categories, favorites: this.favorites.all });
		} catch (err) {
			this.post({ type: 'parseError', message: describeError(err) });
		}
	}

	async handleMessage(message: InboundMessage): Promise<void> {
		const filePath = this.document.uri.fsPath;
		switch (message.type) {
			case 'ready':
				await this.sendInit();
				return;

			case 'apply': {
				const plan = await this.layout.plan(message.ops, message.handlers);
				this.commit(plan, message.group);
				this.post({ type: 'model', model: plan.model });
				return;
			}
			case 'undo':
			case 'redo':
				this.history.step(message.type === 'undo');
				this.noteWritten(filePath);
				this.lastModel = await this.layout.parse();
				this.post({ type: 'model', model: this.lastModel });
				return;

			case 'favorite':
				await this.favorites.set(message.control, message.pinned);
				return;

			case 'documentation':
				await vscode.commands.executeCommand('goforms.openHelp', message.topic);
				return;

			case 'language':
				await chooseLanguage(message.language);
				return;

			case 'openSource': {
				const line = Math.max(0, Math.min(this.document.lineCount - 1, (message.line || 1) - 1));
				const pos = new vscode.Position(line, 0);
				await vscode.commands.executeCommand('vscode.openWith', this.document.uri, 'default', {
					selection: new vscode.Range(pos, pos), preview: false,
				});
				return;
			}

			case 'command': {
				const commands = {
					run: 'goforms.runDesktop', build: 'goforms.build', debug: 'goforms.debug',
					browser: 'goforms.runWasm', setup: 'goforms.checkSetup',
					prepare: 'goforms.prepareProject', newForm: 'goforms.newForm',
				};
				if (!Object.prototype.hasOwnProperty.call(commands, message.name)) return;
				// Launch only a declared action. Long-running commands don't own the edit queue.
				void vscode.commands.executeCommand(commands[message.name], this.document.uri).then(undefined,
					err => this.post({ type: 'error', message: describeError(err) }));
				return;
			}

			case 'wireEvent':
				await this.handleWireEvent(message);
				return;

			case 'gotoHandler':
				await this.handleGotoHandler(message);
				return;

			case 'copy':
				designerClipboard = { data: message.data, source: path.resolve(filePath) };
				return;

			case 'paste':
				if (!designerClipboard) {
					this.post({ type: 'info', message: tr('Сначала скопируйте элемент с помощью Ctrl+C.', 'Nothing to paste. Copy a control first (Ctrl+C).') });
					return;
				}
				this.post({
					type: 'pasteData',
					data: designerClipboard.data,
					sameForm: designerClipboard.source === path.resolve(filePath),
				});
				return;

			case 'viewCode':
				await vscode.commands.executeCommand('goforms.viewCode', this.document.uri);
				return;

			case 'rescanToolbox':
				await this.sendInit();
				return;

			case 'pickImage':
				await this.pickImage(message.id, message.prop);
				return;

			case 'pickDataType':
				await this.pickDataType(message.id);
				return;

			case 'setStartup':
				await vscode.commands.executeCommand('goforms.setStartupForm', this.document.uri);
				return;
		}
	}

	private commit(plan: EditPlan, group?: string): void {
		const file = this.document.uri.fsPath;
		const layout = plan.changes.find(c => c.file === file);
		if (layout && this.lastWrittenText !== undefined && layout.before !== this.lastWrittenText) {
			throw new Error(tr('Разметка изменилась вне дизайнера. Обновите форму перед правкой.',
				'The layout was changed outside the designer. Reload the form before editing.'));
		}
		this.history.commit(plan.changes, group);
		this.lastModel = plan.model;
		if (layout) this.lastWrittenText = layout.after ?? undefined;
	}

	/**
	 * Asks for a picture and copies it into the form's `resources/` folder -
	 * go:embed only reaches files inside the package - then sets the
	 * property to it. A file already there with the same content is reused;
	 * a different one by that name gets a number.
	 */
	private async pickImage(id: string, prop: string): Promise<void> {
		const filePath = this.document.uri.fsPath;
		const picked = await vscode.window.showOpenDialog({
			canSelectMany: false,
			title: tr('Выберите изображение', 'Choose a picture'),
			filters: { [tr('Изображения', 'Pictures')]:  ['png', 'jpg', 'jpeg', 'gif', 'svg'] },
		});
		if (!picked?.length) return;
		try {
			const rel = copyIntoForm(filePath, picked[0].fsPath);
			await this.handleMessage({ type: 'apply', ops: [{ op: 'setProp', id, prop, value: rel }] });
		} catch (err) {
			this.post({ type: 'error', message: describeError(err) });
		}
	}

	/** Asks which of the project's structs a grid's columns are made from. */
	private async pickDataType(id: string): Promise<void> {
		let types: import('./goTool').DataType[] = [];
		try {
			types = await this.tool.projectTypes(this.document.uri.fsPath);
		} catch (err) {
			this.post({ type: 'error', message: describeError(err) });
			return;
		}
		if (!types.length) {
			this.post({ type: 'info', message: tr('Не найдена экспортируемая структура с открытыми полями для столбцов.', 'No exported struct with exported fields was found for the columns.') });
			return;
		}
		const pick = await vscode.window.showQuickPick(
			types.map((t) => ({
				label: `${t.package}.${t.name}`,
				description: t.fields.map((f) => f.name).join(', '),
				detail: t.import,
				t,
			})),
			{ title: tr('GoForms · Столбцы из структуры', 'GoForms · Columns from a type'), placeHolder: tr('Выберите тип записей таблицы', 'The records the grid will show') }
		);
		if (pick) this.post({ type: 'dataType', id, fields: pick.t.fields });
	}

	private async reveal(result: EnsureHandlerResult): Promise<void> {
		const doc = await vscode.workspace.openTextDocument(result.file);
		const editor = await vscode.window.showTextDocument(doc, { preview: false });
		// An existing tab can still be receiving its file watcher update.
		const line = Math.max(0, result.line - 1);
		const pos = new vscode.Position(result.created ? line + 1 : line, result.created ? 1 : 0);
		editor.selection = new vscode.Selection(pos, pos);
		editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
	}

	private async handleGotoHandler(message: { handler: string }): Promise<void> {
		if (!this.lastModel) return;
		const plan = await this.layout.plan([], [{ method: message.handler }]);
		const result = plan.handlers?.[0];
		if (!result) return;
		if (result.created) {
			throw new Error(tr(`Метод ${message.handler} не найден. Создайте его в разделе «События».`,
				`Method ${message.handler} not found. Create it in Events.`));
		}
		await this.reveal(result);
	}

	private async handleWireEvent(message: Extract<InboundMessage, { type: 'wireEvent' }>): Promise<void> {
		if (!this.lastModel) return;
		const plan = await this.layout.plan([
			{ op: 'setEvent', id: message.id, event: message.event, handler: message.handler },
		], [{ method: message.handler, paramType: message.paramType }]);
		const result = plan.handlers?.[0];
		if (!result) throw new Error(tr('Не удалось создать обработчик.', 'Could not create the handler.'));
		this.commit(plan);
		this.post({ type: 'handlerWired', result, model: plan.model });
		if (message.reveal) await this.reveal(result);
	}
}

/**
 * Copies a picture into the form's resources folder and returns its path
 * relative to the form's folder, as the image property takes it. A picture
 * already inside the folder is used where it is.
 */
export function copyIntoForm(designerPath: string, source: string): string {
	const formDir = path.dirname(designerPath);
	const rel = path.relative(formDir, source);
	if (!rel.startsWith('..') && !path.isAbsolute(rel)) {
		return rel.split(path.sep).join('/');
	}
	const dir = path.join(formDir, 'resources');
	fs.mkdirSync(dir, { recursive: true });
	const data = fs.readFileSync(source);
	const ext = path.extname(source);
	// go:embed takes names without spaces or the like most simply.
	const stem = path.basename(source, ext).replace(/[^A-Za-z0-9_.-]+/g, '-') || 'picture';
	for (let n = 1; ; n++) {
		const name = n === 1 ? `${stem}${ext}` : `${stem}-${n}${ext}`;
		const dest = path.join(dir, name);
		if (!fs.existsSync(dest)) {
			fs.writeFileSync(dest, data);
			return `resources/${name}`;
		}
		if (fs.readFileSync(dest).equals(data)) return `resources/${name}`;
	}
}

function describeError(err: unknown): string {
	if (err instanceof Error) {
		return err.message;
	}
	return String(err);
}

export class GoFormsDesignerEditorProvider implements vscode.CustomTextEditorProvider {
	public static readonly viewType = 'goforms.designer';

	/** The document URI of whichever designer webview last had focus - custom
	 * editors aren't `vscode.TextEditor`s, so `window.activeTextEditor` can't
	 * find them; `goforms.openAsText` needs this to know what to reopen when
	 * invoked with no explicit URI (e.g. from the editor/title button while
	 * the designer webview, not a text editor, is the active tab). */
	public activeUri: vscode.Uri | undefined;

	private readonly favorites: Favorites;

	constructor(private readonly context: vscode.ExtensionContext) {
		this.favorites = new Favorites(context.workspaceState);
		context.subscriptions.push(this.favorites);
	}

	public async resolveCustomTextEditor(
		document: vscode.TextDocument,
		webviewPanel: vscode.WebviewPanel,
		_token: vscode.CancellationToken
	): Promise<void> {
		webviewPanel.webview.options = {
			enableScripts: true,
			// The form's own folder too: its embedded pictures are drawn on
			// the canvas from there.
			localResourceRoots: [
				vscode.Uri.joinPath(this.context.extensionUri, 'media'),
				vscode.Uri.file(path.dirname(document.uri.fsPath)),
			],
		};

		webviewPanel.webview.html = this.buildHtml(webviewPanel.webview);

		const tool = new GoFormsTool(this.context);
		const session = new DesignerDocumentSession(tool, document, webviewPanel, this.favorites);
		const favoriteSub = this.favorites.onChange(values => {
			void webviewPanel.webview.postMessage({ type: 'favorites', favorites: values });
		});

		if (webviewPanel.active) {
			this.activeUri = document.uri;
		}
		const viewStateSub = webviewPanel.onDidChangeViewState((e) => {
			if (e.webviewPanel.active) {
				this.activeUri = document.uri;
			}
		});

		const messageSub = webviewPanel.webview.onDidReceiveMessage((message: InboundMessage) => {
			session.enqueue(message);
		});

		// If the underlying file changes on disk from outside the webview
		// (e.g. the user hand-edits the -designer.go file in a text editor
		// tab open side-by-side), re-parse and push a fresh model so the
		// canvas doesn't silently drift from the file on disk.
		//
		// Our own writes come back through here too, and re-initializing for
		// those threw away the user's selection on every edit - see
		// isSelfWrite.
		const refresh = (doc: vscode.TextDocument) => {
			if (doc.uri.toString() !== document.uri.toString() || doc.isDirty || session.isSelfWrite(doc.getText())) return;
			session.enqueue({ type: 'ready' });
		};
		const changeSub = vscode.workspace.onDidChangeTextDocument(e => refresh(e.document));
		const saveSub = vscode.workspace.onDidSaveTextDocument(refresh);
		const configSub = vscode.workspace.onDidChangeConfiguration(e => {
			if (e.affectsConfiguration('goforms.language')) {
				void webviewPanel.webview.postMessage({ type: 'language', language: language() });
			}
		});

		webviewPanel.onDidDispose(() => {
			session.dispose();
			favoriteSub.dispose();
			messageSub.dispose();
			changeSub.dispose();
			saveSub.dispose();
			configSub.dispose();
			viewStateSub.dispose();
			if (this.activeUri?.toString() === document.uri.toString()) {
				this.activeUri = undefined;
			}
		});
	}

	private buildHtml(webview: vscode.Webview): string {
		const nonce = getNonce();
		// gridLayout.js (DataGridView sizing) and renderPlan.js (the canvas
		// diff) must load first; designer.js reads both off the global.
		const gridLayoutUri = webview.asWebviewUri(
			vscode.Uri.joinPath(this.context.extensionUri, 'media', 'gridLayout.js')
		);
		const renderPlanUri = webview.asWebviewUri(
			vscode.Uri.joinPath(this.context.extensionUri, 'media', 'renderPlan.js')
		);
		// dockLayout.js is the port of GoForms' docking, so the canvas can
		// place a docked control where the running form will; panelLayout.js
		// does the same for a FlowLayoutPanel's and a TableLayoutPanel's
		// children, and geometry.js is the snapping and the Format commands.
		const dockLayoutUri = webview.asWebviewUri(
			vscode.Uri.joinPath(this.context.extensionUri, 'media', 'dockLayout.js')
		);
		const panelLayoutUri = webview.asWebviewUri(
			vscode.Uri.joinPath(this.context.extensionUri, 'media', 'panelLayout.js')
		);
		const geometryUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'geometry.js'));
		const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'designer.css'));
		const csp = [
			`default-src 'none'`,
			`img-src ${webview.cspSource} data:`,
			`style-src ${webview.cspSource} 'unsafe-inline'`,
			`script-src 'nonce-${nonce}'`,
			`font-src ${webview.cspSource}`,
		].join('; ');

		return /* html */ `<!DOCTYPE html>
<html lang="${language()}">
<head>
	<meta charset="UTF-8" />
	<meta http-equiv="Content-Security-Policy" content="${csp}" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<link href="${styleUri}" rel="stylesheet" />
	<link href="${webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'workbench.css'))}" rel="stylesheet" />
	<title>GoForms Designer</title>
</head>
<body>
	<div id="app"></div>
	<script nonce="${nonce}" src="${gridLayoutUri}"></script>
	<script nonce="${nonce}" src="${renderPlanUri}"></script>
	<script nonce="${nonce}" src="${dockLayoutUri}"></script>
	<script nonce="${nonce}" src="${panelLayoutUri}"></script>
	<script nonce="${nonce}" src="${geometryUri}"></script>
	${['ui', 'translations', 'toolbox', 'workbench', 'designer'].map(name =>
		`<script nonce="${nonce}" src="${webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', name + '.js'))}"></script>`
	).join('\n\t')}
</body>
</html>`;
	}
}

function getNonce(): string {
	let text = '';
	const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	for (let i = 0; i < 32; i++) {
		text += possible.charAt(Math.floor(Math.random() * possible.length));
	}
	return text;
}

/** The designer file a webview currently has focus on, for commands that run
 * while a custom editor - not a text editor - is the active tab. */
let focusedProvider: GoFormsDesignerEditorProvider | undefined;

export function activeDesignerUri(): vscode.Uri | undefined {
	return focusedProvider?.activeUri;
}

/** Entry point the extension host calls to register the custom editor, plus
 * the two commands that only make sense alongside it: `goforms.openDesigner`
 * reveals the designer for a `*-designer.go` file, and `goforms.openAsText`
 * is its inverse. The file-level commands are registered in extension.ts. */
export function register(context: vscode.ExtensionContext): vscode.Disposable[] {
	const provider = new GoFormsDesignerEditorProvider(context);
	focusedProvider = provider;
	const providerReg = vscode.window.registerCustomEditorProvider(GoFormsDesignerEditorProvider.viewType, provider, {
		webviewOptions: { retainContextWhenHidden: true },
		supportsMultipleEditorsPerDocument: false,
	});

	const openDesignerReg = vscode.commands.registerCommand('goforms.openDesigner', async (uri?: vscode.Uri) => {
		const target = uri ?? vscode.window.activeTextEditor?.document.uri;
		if (!target) {
			vscode.window.showWarningMessage(tr('Сначала откройте файл *-designer.go.', 'GoForms: open a *-designer.go file first.'));
			return;
		}
		await vscode.commands.executeCommand('vscode.openWith', target, GoFormsDesignerEditorProvider.viewType);
	});

	// The companion toggle: jump from the visual designer back to the plain
	// Go source. Custom editors aren't `vscode.TextEditor`s, so when this is
	// invoked with no explicit `uri` (e.g. the editor/title button while the
	// designer webview is the active tab) `window.activeTextEditor` is
	// undefined - fall back to `provider.activeUri`, which the provider keeps
	// up to date via `onDidChangeViewState` (see resolveCustomTextEditor).
	const openAsTextReg = vscode.commands.registerCommand('goforms.openAsText', async (uri?: vscode.Uri) => {
		const target = uri ?? provider.activeUri ?? vscode.window.activeTextEditor?.document.uri;
		if (!target) {
			vscode.window.showWarningMessage(tr('Сначала откройте файл *-designer.go.', 'GoForms: open a *-designer.go file first.'));
			return;
		}
		await vscode.commands.executeCommand('vscode.openWith', target, 'default');
	});

	context.subscriptions.push(providerReg, openDesignerReg, openAsTextReg);
	return [providerReg, openDesignerReg, openAsTextReg];
}
