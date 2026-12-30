// themeEditorProvider.ts implements the theme editor: a CustomTextEditorProvider
// for `*-styles.go`, the file holding a project's single goforms.Theme literal.
//
// It is the designer's architecture at a smaller scale, and deliberately so -
// the Go file stays the source of truth, this module owns no Go-parsing logic,
// and every edit goes out to the helper CLI and comes back as a fresh model.
import * as fs from 'fs';
import * as vscode from 'vscode';
import { language, chooseLanguage, tr, Language } from './i18n';
import { FormHistory } from './history';
import { GoFormsTool, ThemeModel, ThemeOp } from './goTool';

/** Messages sent FROM the webview TO this provider. */
type InboundMessage =
	| { type: 'ready' | 'undo' | 'redo' | 'source' }
	| { type: 'language'; language: Language }
	| { type: 'apply'; ops: ThemeOp[] };

class ThemeDocumentSession {
	private lastWrittenText?: string;
	private queue: Promise<void> = Promise.resolve();
	private readonly history = new FormHistory(() => this.document.isDirty);

	constructor(
		private readonly tool: GoFormsTool,
		private readonly document: vscode.TextDocument,
		private readonly panel: vscode.WebviewPanel
	) {}

	private show(model: ThemeModel): void {
		void this.panel.webview.postMessage({ type: 'model', model, ...this.history.state, language: language() });
	}

	refresh(doc: vscode.TextDocument): void {
		if (doc.uri.toString() !== this.document.uri.toString() || doc.isDirty) return;
		if (doc.getText() !== this.lastWrittenText) this.enqueue({ type: 'ready' });
	}

	enqueue(message: InboundMessage): void {
		this.queue = this.queue.then(() => this.handle(message)).catch(error => {
			void this.panel.webview.postMessage({
				type: message.type === 'ready' ? 'parseError' : 'error',
				message: error instanceof Error ? error.message : String(error),
			});
		});
	}

	private async handle(message: InboundMessage): Promise<void> {
		const file = this.document.uri.fsPath;
		switch (message.type) {
			case 'source':
				await vscode.commands.executeCommand('vscode.openWith', this.document.uri, 'default');
				return;
			case 'language':
				await chooseLanguage(message.language);
				return;
			case 'apply': {
				const plan = await this.tool.themePlan(file, message.ops);
				if (this.document.isClosed) return;
				this.history.commit(plan.changes);
				this.lastWrittenText = plan.changes[0]?.after ?? this.lastWrittenText;
				this.show(plan.model);
				return;
			}
			case 'undo': case 'redo':
				this.history.step(message.type === 'undo');
				this.lastWrittenText = fs.readFileSync(file, 'utf8');
				break;
			case 'ready': break;
			default: return;
		}
		this.show(await this.tool.themeParse(file));
	}
}

export class GoFormsThemeEditorProvider implements vscode.CustomTextEditorProvider {
	public static readonly viewType = 'goforms.themeEditor';

	constructor(private readonly context: vscode.ExtensionContext) {}

	public async resolveCustomTextEditor(
		document: vscode.TextDocument,
		webviewPanel: vscode.WebviewPanel,
		_token: vscode.CancellationToken
	): Promise<void> {
		webviewPanel.webview.options = {
			enableScripts: true,
			localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')],
		};
		webviewPanel.webview.html = this.buildHtml(webviewPanel.webview);

		const session = new ThemeDocumentSession(new GoFormsTool(this.context), document, webviewPanel);

		const messageSub = webviewPanel.webview.onDidReceiveMessage((message: InboundMessage) => {
			session.enqueue(message);
		});

		// Hand-edits to the file in a text tab open beside this one should
		// show up here, or the panel silently drifts from what is on disk.
		const changeSub = vscode.workspace.onDidChangeTextDocument(e => session.refresh(e.document));
		const saveSub = vscode.workspace.onDidSaveTextDocument(doc => session.refresh(doc));
		const languageSub = vscode.workspace.onDidChangeConfiguration(e => {
			if (e.affectsConfiguration('goforms.language')) {
				void webviewPanel.webview.postMessage({ type: 'language', language: language() });
			}
		});
		webviewPanel.onDidDispose(() => {
			messageSub.dispose();
			changeSub.dispose();
			saveSub.dispose();
			languageSub.dispose();
		});
	}

	private buildHtml(webview: vscode.Webview): string {
		const nonce = getNonce();
		const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'theme.js'));
		const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'theme.css'));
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
	<title>${tr('Тема GoForms', 'GoForms Theme')}</title>
</head>
<body>
	<header id="theme-tools"></header>
	<div id="app">
		<div id="fields"></div>
		<div id="preview"></div>
	</div>
	<div id="toast-stack" role="status"></div>
	<script nonce="${nonce}" src="${webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'ui.js'))}"></script>
	<script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
	}
}

function getNonce(): string {
	const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	let text = '';
	for (let i = 0; i < 32; i++) {
		text += possible.charAt(Math.floor(Math.random() * possible.length));
	}
	return text;
}

/** Registers the theme editor and the two commands that open it. */
export function register(context: vscode.ExtensionContext): vscode.Disposable[] {
	const provider = new GoFormsThemeEditorProvider(context);
	const providerReg = vscode.window.registerCustomEditorProvider(
		GoFormsThemeEditorProvider.viewType,
		provider,
		{ webviewOptions: { retainContextWhenHidden: true }, supportsMultipleEditorsPerDocument: false }
	);

	// The styles file is one per project and easy to lose track of, so this
	// finds it rather than asking where it is.
	const editThemeReg = vscode.commands.registerCommand('goforms.editTheme', async (uri?: vscode.Uri) => {
		const target = uri ?? (await findStylesFile());
		if (!target) {
			vscode.window.showWarningMessage(
				tr('В проекте нет файла *-styles.go. Создайте тему командой GoForms или добавьте в файл определение goforms.Theme{...}.', 'GoForms: no *-styles.go found in this workspace. Create a project with a theme, or add the file yourself - it needs one goforms.Theme{...} literal.')
			);
			return;
		}
		await vscode.commands.executeCommand('vscode.openWith', target, GoFormsThemeEditorProvider.viewType);
	});

	const openAsTextReg = vscode.commands.registerCommand('goforms.openThemeAsText', async (uri?: vscode.Uri) => {
		const target = uri ?? (await findStylesFile());
		if (!target) {
			vscode.window.showWarningMessage(tr('Откройте проект с файлом темы *-styles.go.', 'GoForms: no *-styles.go found in this workspace.'));
			return;
		}
		await vscode.commands.executeCommand('vscode.openWith', target, 'default');
	});

	context.subscriptions.push(providerReg, editThemeReg, openAsTextReg);
	return [providerReg, editThemeReg, openAsTextReg];
}

/** Locates the workspace's styles file, asking only when there is more than
 * one - a project has one theme, so a prompt is normally just in the way. */
async function findStylesFile(): Promise<vscode.Uri | undefined> {
	const found = await vscode.workspace.findFiles('**/*-styles.go', '**/{node_modules,vendor}/**', 20);
	if (found.length === 0) {
		return undefined;
	}
	if (found.length === 1) {
		return found[0];
	}
	const picked = await vscode.window.showQuickPick(
		found.map((uri) => ({ label: vscode.workspace.asRelativePath(uri), uri })),
		{ title: tr('Выберите тему для редактирования', 'GoForms: which theme?') }
	);
	return picked?.uri;
}
