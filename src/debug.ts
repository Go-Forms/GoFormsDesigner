// debug.ts - making F5 do something in a GoForms project.
//
// A new project got a tasks.json and no launch.json, so F5 in a fresh window
// opened the "select a debugger" quick pick and, if you picked wrong, wrote a
// configuration for something else. Debugging a GUI app is where a debugger
// earns its keep - a breakpoint in a Click handler stops with the form still
// on screen - so it should be the key it is everywhere else, not a setup step.
//
// New projects get the file from templates/common. This is for the ones that
// already exist, and for a project whose launch.json someone else wrote.
import * as path from 'path';
import * as vscode from 'vscode';
import { tr } from './i18n';
import { resolveProject } from './build';

// Use the relative module path in workspaces with several projects. Both
// localized names refer to the same entry even after switching languages.
function configurations(root: vscode.Uri) {
	const workspace = vscode.workspace.getWorkspaceFolder(root)!;
	const relative = path.relative(workspace.uri.fsPath, root.fsPath).split(path.sep).join('/');
	const program = '${workspaceFolder}' + (relative ? '/' + relative : '');
	const suffix = relative ? ' · ' + relative : '';
	return [
		['GoForms: Отладка', 'GoForms: debug'],
		['GoForms: Запуск без отладки', 'GoForms: run'],
	].map(([ru, en], index) => {
		const config: vscode.DebugConfiguration = {
			name: tr(ru, en) + suffix, type: 'go', request: 'launch', mode: 'debug', program, cwd: program,
			...(index === 1 ? { noDebug: true } : {}),
		};
		return { config, matches: (entry: Record<string, unknown>) =>
			entry.name === en + suffix || entry.name === ru + suffix };
	});
}

export function registerDebugCommands(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.commands.registerCommand('goforms.addDebugConfig', (uri?: vscode.Uri) => addDebugConfig(uri)),
		vscode.commands.registerCommand('goforms.debug', (uri?: vscode.Uri) => startDebugging(uri))
	);
}

/** Adds the launch configurations to this workspace folder.
 *
 * It goes through the `launch` configuration rather than writing the file, so
 * VS Code creates or merges launch.json itself - including keeping whatever
 * comments and other configurations are already in it, which a rewrite here
 * would throw away. */
async function addDebugConfig(uri?: vscode.Uri): Promise<void> {
	const folder = await debugFolder(uri);
	if (!folder) {
		return;
	}

	const launch = vscode.workspace.getConfiguration('launch', folder);
	const existing = launch.get<Record<string, unknown>[]>('configurations') ?? [];
	const missing = configurations(folder).filter(({ matches }) => !existing.some(matches)).map(({ config }) => config);

	if (missing.length === 0) {
		vscode.window.showInformationMessage(tr('Отладка уже настроена. Для запуска нажмите F5.', 'GoForms: this project already has its debug configurations. Press F5.'));
		return;
	}

	try {
		await launch.update('configurations', [...existing, ...missing], vscode.ConfigurationTarget.WorkspaceFolder);
	} catch (err) {
		vscode.window.showErrorMessage(tr(`Не удалось сохранить параметры отладки. ${(err as Error).message}`, `GoForms: could not write the debug configuration - ${(err as Error).message}`));
		return;
	}
	await warnIfNoGoExtension();
	vscode.window.showInformationMessage(
		tr(`Теперь для отладки можно нажать F5. В launch.json добавлены конфигурации ${missing.map(m => m.name).join(', ')}.`, `GoForms: added ${missing.map((m) => m.name).join(' and ')} to launch.json. F5 now debugs this project.`)
	);
}

async function startDebugging(uri?: vscode.Uri): Promise<void> {
	const folder = await debugFolder(uri);
	if (!folder) {
		return;
	}
	if (!(await warnIfNoGoExtension())) {
		return;
	}

	const launch = vscode.workspace.getConfiguration('launch', folder);
	const existing = launch.get<Record<string, unknown>[]>('configurations') ?? [];
	const { matches, config } = configurations(folder)[0];
	const saved = existing.find(matches);
	await vscode.debug.startDebugging(vscode.workspace.getWorkspaceFolder(folder), saved ? String(saved.name) : config);
}

/** The workspace folder to debug: the one holding the project's go.mod. */
async function debugFolder(target?: vscode.Uri): Promise<vscode.Uri | undefined> {
	const project = await resolveProject(target);
	if (!project) {
		return undefined;
	}
	const uri = vscode.Uri.file(project.root);
	if (!vscode.workspace.getWorkspaceFolder(uri)) {
		// A launch configuration is stored per workspace folder; a project
		// reached from outside the open folders has nowhere to put one.
		vscode.window.showErrorMessage(
			tr(`Сначала откройте папку проекта ${project.name} в VS Code.`, `GoForms: ${project.name} is not inside an open folder, so there is nowhere to store a debug configuration. Open its folder first.`)
		);
		return undefined;
	}
	return uri;
}

/** Reports whether the Go extension is installed, and says what is missing if
 * not: `"type": "go"` means nothing without it, and F5 would fail with an
 * error about an unknown debug type rather than about the real problem. */
async function warnIfNoGoExtension(): Promise<boolean> {
	if (vscode.extensions.getExtension('golang.go')) {
		return true;
	}
	const choice = await vscode.window.showWarningMessage(
		tr('Для отладки установите расширение Go (golang.go).', 'GoForms: debugging needs the Go extension (golang.go), which provides the debugger itself. It is not installed.'),
		tr('Найти расширение', 'Install it'),
		tr('Продолжить', 'Continue anyway')
	);
	if (choice === tr('Найти расширение', 'Install it')) {
		await vscode.commands.executeCommand('workbench.extensions.search', 'golang.go');
		return false;
	}
	return choice === tr('Продолжить', 'Continue anyway');
}
