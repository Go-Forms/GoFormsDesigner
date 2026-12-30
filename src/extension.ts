// extension.ts - activation entry point for GoForms Designer.
//
// It owns the commands that act on files from the outside (scaffolding a
// project or a form, tidying a designer file) and delegates the visual
// designer itself to designerEditorProvider.ts.
import * as fs from 'fs/promises';
import * as path from 'path';
import * as vscode from 'vscode';
import { tr, chooseLanguage, language } from './i18n';
import { localizeTemplate } from './templateText';
import { register as registerDesigner, activeDesignerUri } from './designerEditorProvider';
import { register as registerTheme } from './themeEditorProvider';
import {
	scaffoldProject,
	isGoFormsCheckout,
	projectTemplates,
	themeChoices,
	themeTokens,
	copyTemplateFile,
	generateLogicFile,
	pathExists,
	resolveFrameworkPath,
	validateGoIdentifier,
	validateModuleName,
} from './scaffold';
import { registerBuildCommands, resolveProject } from './build';
import { registerDebugCommands } from './debug';
import { registerNavigation } from './navigate';
import { stopAllServers } from './serve';
import { registerStatus } from './status';
import { describeTools } from './tools';
import { registerStartup } from './startup';
import { registerUpdates } from './updates';

export function activate(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.commands.registerCommand('goforms.createProject', () => createProject(context)),
		vscode.commands.registerCommand('goforms.quickStart', () => createProject(context, true)),
		vscode.commands.registerCommand('goforms.openHelp', (topic?: unknown) => openHelp(context, topic)),
		vscode.commands.registerCommand('goforms.chooseLanguage', () => chooseLanguage()),
		vscode.commands.registerCommand('goforms.newForm', (folderUri?: vscode.Uri) => newForm(context, folderUri)),
		vscode.commands.registerCommand('goforms.newTheme', (folderUri?: vscode.Uri) => newTheme(context, folderUri)),
		vscode.commands.registerCommand('goforms.setFrameworkPath', () => setFrameworkPath()),
		vscode.commands.registerCommand('goforms.tidyDesignerFile', (uri?: vscode.Uri) => tidyDesignerFile(context, uri)),
		vscode.commands.registerCommand('goforms.checkSetup', () => checkSetup(context))
	);

	registerBuildCommands(context);
	registerDebugCommands(context);
	registerNavigation(context);
	registerStartup(context);
	registerUpdates(context);
	registerStatus(context);
	registerDesigner(context);
	registerTheme(context);
	void openCreatedProject(context).catch(error => void vscode.window.showErrorMessage(String(error)));
}

/** Keep the manual usable during an offline contest. Only resolve known
 * topics or a single built-in type name inside the shipped directory. */
export async function openHelp(context: vscode.ExtensionContext, topic?: unknown): Promise<void> {
	const file = vscode.Uri.joinPath(context.extensionUri, 'docs', language() === 'ru' ? 'designer.ru.md' : 'designer.md');
	let fragment = '';
	if (topic && topic !== 'designer') {
		fragment = 'api';
		if (typeof topic === 'string' && /^[A-Z][A-Za-z0-9]{0,62}$/.test(topic)) {
			// A user-defined control may be absent from the bundled reference.
			const manual = await fs.readFile(file.fsPath, 'utf8');
			if (manual.replace(/\r/g, '').includes('\n## ' + topic + '\n')) fragment = topic.toLowerCase();
		}
	}
	await vscode.commands.executeCommand('markdown.showPreview', file.with({ fragment }));
}

export function deactivate(): void {
	stopAllServers();
}

const pendingKey = 'goforms.openNewProject';
const formEntry = (root: string) => path.join(root, 'Forms', 'MainForm', 'MainForm-designer.go');

async function openCreatedProject(context: vscode.ExtensionContext): Promise<void> {
	const root = context.globalState.get<string>(pendingKey);
	if (!root || !vscode.workspace.workspaceFolders?.some(f => path.relative(root, f.uri.fsPath) === '')) return;
	await context.globalState.update(pendingKey, undefined);
	const file = formEntry(root);
	if (pathExists(file)) {
		await vscode.commands.executeCommand('goforms.openDesigner', vscode.Uri.file(file));
	}
}

async function createProject(context: vscode.ExtensionContext, quick = false): Promise<void> {
	const templates = projectTemplates();
	const title = tr('GoForms · Новый проект', 'GoForms · New project');
	const configure = {
		label: tr('Настроить проект…', 'Customize project…'),
		description: tr('Выбрать тему или локальную копию GoForms', 'Choose a theme or a local GoForms checkout'),
		template: undefined,
	};
	const pick = quick ? templates[0] : await vscode.window.showQuickPick([...templates, configure], {
		title, placeHolder: tr('Выберите шаблон. Системную тему можно изменить позже.', 'Choose a template. You can change the system theme later.'),
	});
	if (!pick) return;
	const advanced = !pick.template;
	const kind = pick.template ? pick : await vscode.window.showQuickPick(templates, { title });
	if (!kind?.template) return;
	const [parent] = await vscode.window.showOpenDialog({
		canSelectFolders: true, canSelectFiles: false, canSelectMany: false,
		title: tr('Где создать папку проекта?', 'Choose a parent folder for the project'),
		openLabel: tr('Выбрать папку', 'Choose folder'),
	}) ?? [];
	if (!parent) return;
	let suggestion = 'MyApp';
	for (let n = 2; pathExists(path.join(parent.fsPath, suggestion)); n++) suggestion = 'MyApp' + n;
	const name = await vscode.window.showInputBox({
		title, value: suggestion,
		prompt: tr('Имя проекта для папки и модуля Go', 'Project folder and Go module name'),
		validateInput: value => validateModuleName(value) || (pathExists(path.join(parent.fsPath, value))
			? tr('Папка уже существует. Выберите другое имя.', 'Folder already exists. Choose another name.') : undefined),
	});
	if (!name) return;
	const themes = themeChoices();
	let theme = themes[0];
	let framework: string | undefined;
	if (advanced) {
		const mod = await fs.readFile(path.join(context.extensionPath, 'templates', 'common', 'go.mod'), 'utf8');
		const publishedVersion = /github\.com\/Go-Forms\/GoForms\s+(v[\w.+-]+)/.exec(mod)?.[1];
		const source = await vscode.window.showQuickPick([
			{ label: tr('Опубликованная версия GoForms', 'Published GoForms module'), description: publishedVersion, local: false },
			{ label: tr('Локальная копия GoForms', 'Local GoForms checkout'), description: 'replace → go.mod', local: true },
		], { title: tr('Откуда взять GoForms?', 'Where should GoForms come from?') });
		if (!source) return;
		if (source.local) {
			framework = await resolveFrameworkPath(parent.fsPath);
			if (!framework) return;
		}
		const choice = await vscode.window.showQuickPick(
			themes.map(c => ({ ...c, description: c.description.replace('<project>', name) })),
			{ title: tr('Оформление приложения', 'Application theme') }
		);
		if (!choice) return;
		theme = choice;
	}
	let root: string;
	try {
		root = await scaffoldProject(path.join(context.extensionPath, 'templates'), {
			template: kind.template, name, theme, framework, parent: parent.fsPath,
		});
	} catch (error) {
		void vscode.window.showErrorMessage(tr('Не удалось создать проект. ', 'Could not create the project. ') + String(error));
		return;
	}
	const inside = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(root));
	if (inside) {
		await vscode.commands.executeCommand('goforms.openDesigner', vscode.Uri.file(formEntry(root)));
		return;
	}
	// The folder opens in a new extension host. Never run generated code here.
	await context.globalState.update(pendingKey, root);
	await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(root), { forceNewWindow: false });
}

async function newForm(context: vscode.ExtensionContext, folderUri?: vscode.Uri): Promise<void> {
	const targetFolder = await resolveTargetFolder(folderUri);
	if (!targetFolder) {
		return;
	}

	// A form made for a purpose, as Visual Studio's Add New Item offers:
	// each one is a pair of files under templates/forms that the designer
	// opens like any other.
	const kind = await vscode.window.showQuickPick(formTemplates(), {
		title: tr('GoForms · Новая форма', 'GoForms: New Form'),
		placeHolder: tr('Выберите шаблон формы', 'What kind of form?'),
	});
	if (!kind) {
		return;
	}

	const formName = await vscode.window.showInputBox({
		title: tr('GoForms · Новая форма', 'GoForms: New Form'),
		prompt: tr('Имя формы. Например, SettingsForm', 'Form name (PascalCase recommended)'),
		placeHolder: 'SettingsForm',
		validateInput: validateGoIdentifier,
	});
	if (!formName) {
		return;
	}

	const formDir = path.join(targetFolder, formName);
	if (pathExists(formDir)) {
		vscode.window.showErrorMessage(tr(`Папка ${formDir} уже существует. Выберите другое имя.`, `"${formDir}" already exists. Choose a different form name.`));
		return;
	}

	const packageName = formName.toLowerCase();
	const designerPath = path.join(formDir, `${formName}-designer.go`);
	const logicPath = path.join(formDir, `${formName}.go`);

	try {
		await fs.mkdir(formDir);
		if (kind.template) {
			const dir = path.join(context.extensionPath, 'templates', 'forms', kind.template);
			const fill = (text: string) => localizeTemplate('form.go', text).split('{{FORM}}').join(formName).split('{{PACKAGE}}').join(packageName);
			await fs.writeFile(designerPath, fill(await fs.readFile(path.join(dir, 'FORM-designer.go'), 'utf8')), 'utf8');
			await fs.writeFile(logicPath, fill(await fs.readFile(path.join(dir, 'FORM.go'), 'utf8')), 'utf8');
		} else {
			await fs.writeFile(designerPath, generateDesignerFile(formName, packageName), 'utf8');
			await fs.writeFile(logicPath, generateLogicFile(formName, packageName), 'utf8');
		}
	} catch (err) {
		vscode.window.showErrorMessage(tr(`Не удалось создать форму. ${(err as Error).message}`, `Failed to create form: ${(err as Error).message}`));
		return;
	}

	await vscode.commands.executeCommand('goforms.openDesigner', vscode.Uri.file(designerPath));
}

/** Adds a theme to a project that was created without one.
 *
 * A project answers "how should this look" once, when it is created, and a
 * project that answered "the default" had no way back: the theme editor edits
 * `<name>-styles.go`, and there was nothing to open. This writes that file,
 * from the same starting points the project wizard offers, and adds the
 * SetTheme call to main() - without which the file is written and ignored,
 * which is worse than not having it.
 */
async function newTheme(context: vscode.ExtensionContext, folderUri?: vscode.Uri): Promise<void> {
	const project = await resolveProject(folderUri);
	if (!project) {
		return;
	}

	const stylesPath = path.join(project.root, `${project.name}-styles.go`);
	if (pathExists(stylesPath)) {
		const open = await vscode.window.showWarningMessage(
			tr(`В проекте уже есть тема ${path.basename(stylesPath)}.`, `${path.basename(stylesPath)} already exists - this project has a theme.`),
			tr('Открыть', 'Open it')
		);
		if (open) {
			await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(stylesPath));
		}
		return;
	}

	const choice = await vscode.window.showQuickPick(
		themeChoices().filter((t) => t.styles).map((t) => ({ label: t.label, detail: t.detail, choice: t })),
		{ title: tr(`GoForms · Тема приложения ${project.name}`, `GoForms: theme for ${project.name}`), matchOnDetail: true }
	);
	if (!choice) {
		return;
	}

	try {
		const template = path.join(context.extensionPath, 'templates', 'styles', '{{MODULE}}-styles.go');
		const tokens = { MODULE: project.name, ...themeTokens(choice.choice) };
		await copyTemplateFile(template, stylesPath, tokens);
	} catch (err) {
		vscode.window.showErrorMessage(tr(`Не удалось записать тему. ${(err as Error).message}`, `Failed to write the theme: ${(err as Error).message}`));
		return;
	}

	const wired = await wireSetTheme(path.join(project.root, 'main.go'));
	await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(stylesPath));
	vscode.window.showInformationMessage(
		wired
			? tr(`Создан файл ${path.basename(stylesPath)}. В main.go добавлен вызов SetTheme.`, `GoForms: added ${path.basename(stylesPath)} and called SetTheme in main.go.`)
			: tr(`Создан файл ${path.basename(stylesPath)}. Вызовите goforms.SetTheme(Theme()) перед созданием первой формы.`, `GoForms: added ${path.basename(stylesPath)}. Call goforms.SetTheme(Theme()) before the first form is created.`)
	);
}

/** Adds `goforms.SetTheme(Theme())` to main(), before the first form is
 * created - a theme applied afterwards leaves the form already built with the
 * old one. Reports false if the file is not shaped the way the templates
 * write it, rather than guessing at an edit. */
async function wireSetTheme(mainPath: string): Promise<boolean> {
	let source: string;
	try {
		source = await fs.readFile(mainPath, 'utf8');
	} catch {
		return false;
	}
	if (/SetTheme\s*\(/.test(source)) {
		return true;
	}

	const lines = source.split('\n');
	const mainLine = lines.findIndex((l) => /^func\s+main\s*\(\s*\)\s*{/.test(l));
	if (mainLine < 0) {
		return false;
	}
	lines.splice(mainLine + 1, 0, '\tgoforms.SetTheme(Theme())');
	try {
		await fs.writeFile(mainPath, lines.join('\n'), 'utf8');
		return true;
	} catch {
		return false;
	}
}

async function resolveTargetFolder(folderUri?: vscode.Uri): Promise<string | undefined> {
	if (folderUri) {
		if (folderUri.fsPath.endsWith('-designer.go')) {
			// Forms/MainForm/MainForm-designer.go → Forms, not the file itself.
			const here = path.dirname(folderUri.fsPath);
			return path.basename(here).toLowerCase() === path.basename(folderUri.fsPath, '-designer.go').toLowerCase()
				? path.dirname(here) : here;
		}
		return (await fs.stat(folderUri.fsPath)).isDirectory() ? folderUri.fsPath : path.dirname(folderUri.fsPath);
	}
	const defaultUri = vscode.workspace.workspaceFolders?.[0]?.uri;
	const picked = await vscode.window.showOpenDialog({
		canSelectFolders: true,
		canSelectFiles: false,
		canSelectMany: false,
		title: tr('Выберите папку для новой формы', 'Choose a folder to create the new form in'),
		defaultUri,
	});
	return picked?.[0]?.fsPath;
}

/** The kinds of form New Form offers. `template` names a folder under
 * templates/forms; the empty form is generated here. */
function formTemplates(): (vscode.QuickPickItem & { template?: string })[] {
	return [
		{ label: tr('Пустая форма', 'Empty form'), description: tr('Без готовых элементов', 'A blank form') },
		{ label: tr('Диалог', 'Dialog'), description: tr('Сообщение и кнопки «ОК» и «Отмена» для ShowDialogAsync', 'A message with OK and Cancel for ShowDialogAsync'), template: 'dialog' },
		{ label: tr('О программе', 'About Box'), description: tr('Название, версия, автор и описание', 'Product name, version, copyright and a description'), template: 'about' },
		{ label: tr('Форма входа', 'Login Form'), description: tr('Имя, пароль и кнопки «ОК» и «Отмена»', 'User name and password, OK and Cancel'), template: 'login' },
		{ label: tr('Заставка', 'Splash Screen'), description: tr('Название и индикатор загрузки. Окно закроется через две секунды', 'A title and progress bar. Closes after two seconds'), template: 'splash' },
	];
}

function generateDesignerFile(formName: string, packageName: string): string {
	return `package ${packageName}

import "github.com/Go-Forms/GoForms"

// ${formName}-designer.go is the generated-looking half of the WinForms-style
// partial-class split: field declarations and initializeComponent() live
// here. Hand-written logic and event handler bodies belong in ${formName}.go.
// The GoForms Designer regenerates only this file.
type ${formName} struct {
	*goforms.Form
}

// New${formName} mirrors "new ${formName}()" - allocate, then initializeComponent.
func New${formName}() *${formName} {
	f := &${formName}{Form: goforms.NewForm("${formName}", 500, 350)}
	f.initializeComponent()
	return f
}

// initializeComponent mirrors the WinForms designer's InitializeComponent():
// pure layout, no business logic.
func (f *${formName}) initializeComponent() {
	f.SetClientSize(500, 350)
	f.CenterOnScreen()
}
`;
}

// ---------------------------------------------------------------------------
// goforms.setFrameworkPath
// ---------------------------------------------------------------------------

async function setFrameworkPath(): Promise<void> {
	const picked = await vscode.window.showOpenDialog({
		canSelectFolders: true,
		canSelectFiles: false,
		canSelectMany: false,
		title: tr('Выберите папку GoForms с файлом go.mod', 'Select your GoForms framework folder (containing go.mod)'),
	});
	if (!picked || picked.length === 0) {
		return;
	}
	const chosen = picked[0].fsPath;
	if (!await isGoFormsCheckout(chosen)) {
		void vscode.window.showErrorMessage(tr('В выбранной папке нет модуля GoForms. Проверьте go.mod.', 'This folder does not contain a GoForms module. Check go.mod.'));
		return;
	}
	await vscode.workspace.getConfiguration('goforms').update('frameworkPath', chosen, vscode.ConfigurationTarget.Global);
	vscode.window.showInformationMessage(tr(`Путь к GoForms сохранён. ${chosen}`, `GoForms framework path set to ${chosen}.`));
}

// ---------------------------------------------------------------------------
// goforms.tidyDesignerFile
// ---------------------------------------------------------------------------

/** Runs the designer file's garbage collector (see tool/tidy.go) over one
 * file on demand.
 *
 * The designer already tidies after every edit it makes, so this is for the
 * cases it never sees: a file edited by hand, merged from a branch, or
 * generated by an older release. */
async function tidyDesignerFile(context: vscode.ExtensionContext, uri?: vscode.Uri): Promise<void> {
	const target = uri ?? vscode.window.activeTextEditor?.document.uri ?? activeDesignerUri();
	if (!target) {
		vscode.window.showErrorMessage(tr('Сначала откройте файл *-designer.go.', 'Open a *-designer.go file first.'));
		return;
	}
	if (!target.fsPath.endsWith('-designer.go')) {
		vscode.window.showErrorMessage(tr(`Файл ${path.basename(target.fsPath)} не содержит разметку GoForms.`, `${path.basename(target.fsPath)} is not a GoForms designer file.`));
		return;
	}

	// The tool writes the file directly, so an editor holding unsaved changes
	// for it would overwrite the tidied version on its next save.
	const open = vscode.workspace.textDocuments.find((d) => d.uri.fsPath === target.fsPath);
	if (open?.isDirty) {
		if (!await open.save()) {
			void vscode.window.showErrorMessage(tr('Сохраните файл, чтобы продолжить.', 'Save the file to continue.'));
			return;
		}
	}

	try {
		const { GoFormsTool } = require('./goTool');
		const result = await new GoFormsTool(context).tidy(target.fsPath);
		if (!result.changed) {
			vscode.window.showInformationMessage(tr(`Файл ${path.basename(target.fsPath)} уже в порядке.`, `${path.basename(target.fsPath)} is already clean.`));
			return;
		}
		const dropped = [
			result.statements && tr(`лишних вызовов — ${result.statements}`, `${result.statements} redundant call(s)`),
			result.fields && tr(`дублирующихся полей — ${result.fields}`, `${result.fields} duplicate field(s)`),
			result.comments && tr(`закомментированных команд — ${result.comments}`, `${result.comments} commented-out statement(s)`),
		].filter(Boolean);
		// Moving is reported separately from dropping: nothing was lost, a
		// control was simply put back below the container it is added to.
		const parts = [
			dropped.length && tr(`Удалено ${dropped.join(', ')}`, `removed ${dropped.join(', ')}`),
			result.moved && tr(`Перемещено блоков под их контейнеры — ${result.moved}`, `moved ${result.moved} control block(s) below their container`),
		].filter(Boolean);
		vscode.window.showInformationMessage(tr(`Файл ${path.basename(target.fsPath)} упорядочен. ${parts.join('. ')}.`, `Tidied ${path.basename(target.fsPath)}: ${parts.join('; ')}.`));
	} catch (err) {
		vscode.window.showErrorMessage(tr(`Не удалось упорядочить файл. ${err instanceof Error ? err.message : String(err)}`, `GoForms: tidy failed - ${err instanceof Error ? err.message : String(err)}`));
	}
}

/** Reports whether the extension can actually do its job here: which `go` it
 * found, whether the helper CLI builds and answers, and where the framework
 * checkout is.
 *
 * Without this, a Go the editor cannot see looks the same as no Go at all,
 * and the only symptom is the designer failing to open a file. */
async function checkSetup(context: vscode.ExtensionContext): Promise<void> {
	const { GoFormsTool, findGo } = require('./goTool');
	const lines: string[] = [tr(`Платформа — ${process.platform} ${process.arch}`, `Platform: ${process.platform} ${process.arch}`)];

	let goFound = false;
	try {
		const { go, searched } = findGo();
		lines.push(`Go: ${go}`);
		lines.push(tr(`  Проверены ${searched.join(', ')}`, `  searched: ${searched.join(', ')}`));
		goFound = true;
	} catch (err) {
		lines.push(tr(`Go не найден`, `Go: NOT FOUND`));
		lines.push(`  ${err instanceof Error ? err.message.replace(/\n+/g, ' ') : String(err)}`);
	}

	if (goFound) {
		try {
			const tool = new GoFormsTool(context);
			const binary = await tool.ensureBinary();
			const catalog = await tool.catalog();
			lines.push(tr(`Помощник конструктора — ${binary}`, `Helper CLI: ${binary}`));
			lines.push(tr(`  Доступно типов элементов — ${Object.keys(catalog).length - 1}`, `  built and answering - ${Object.keys(catalog).length} control types`));
		} catch (err) {
			lines.push(tr(`Помощник конструктора недоступен`, `Helper CLI: FAILED`));
			lines.push(`  ${err instanceof Error ? err.message : String(err)}`);
		}
	}

	const framework = vscode.workspace.getConfiguration('goforms').get<string>('frameworkPath');
	lines.push(tr(`Локальная копия GoForms — ${framework?.trim() || 'путь не задан'}`, `Framework path: ${framework?.trim() || '(not set - will be asked for, or auto-detected)'}`));

	// The build targets. Only Go is needed for the desktop and the browser;
	// Android adds the fyne CLI and an NDK, and adb to install the result.
	lines.push('');
	lines.push(tr('Для сборки понадобятся', 'Build targets:'));
	lines.push(tr('  Приложение для компьютера — Go, компилятор C и библиотеки Fyne', '  Desktop requires Go, a C compiler and Fyne platform dependencies'));
	lines.push(tr('  Браузер — Go с файлом wasm_exec.js', '  WebAssembly: needs only Go (wasm_exec.js below comes with it)'));
	lines.push(tr('  Android — fyne, Android NDK и adb для установки', '  Android: needs the fyne CLI and the Android NDK; adb to install'));
	for (const line of describeTools()) {
		lines.push('  ' + line);
	}
	lines.push('');
	lines.push(tr('Если не хватает инструментов, откройте инструкцию по настройке GoForms. Она доступна без интернета.', 'Missing something? Run "GoForms: Open Setup Guide" - the guides are bundled and work offline.'));

	const channel = vscode.window.createOutputChannel('GoForms');
	context.subscriptions.push(channel);
	channel.clear();
	channel.appendLine(lines.join('\n'));
	channel.show(true);
}
