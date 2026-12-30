// build.ts - builds a GoForms project for the desktop, the browser
// (WebAssembly) or Android from inside the editor.
//
// Every build is a sequence of plain processes shown in a terminal panel, so
// what the extension does is exactly what the README says to do by hand -
// there is no hidden step, and a failure is the compiler's own message with
// a clickable file:line. Processes are spawned without a shell, so a path
// with a space or a `$` in it means the same thing on Windows and Linux.
//
// Nothing here needs the network. The WebAssembly loader page ships with the
// extension, wasm_exec.js is taken from the Go installation, and the Android
// packaging is the fyne CLI plus an NDK that are both looked for locally and
// explained by a bundled guide when missing (see tools.ts). The only thing
// that has to have happened online, once, is fetching the modules go.mod
// names - `go mod download` - which is true of any Go project.
import * as cp from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { language, tr } from './i18n';
import { findGo, GoNotFoundError } from './goTool';
import { findAdb, findFyne, findNdk, findWasmExec, looksLikeNdk, ToolNotFoundError } from './tools';
import { serveDirectory, stopAllServers } from './serve';

export type Target = 'desktop' | 'wasm' | 'android';

// ---------------------------------------------------------------------------
// The project
// ---------------------------------------------------------------------------

export interface Project {
	/** The directory holding go.mod. */
	root: string;
	/** The `module` line of go.mod. */
	module: string;
	/** The last path element of the module: what the binary is called. */
	name: string;
	/** Reverse-DNS id for Android and the web manifest. */
	appId: string;
	/** Human name for the launcher and the page title. */
	displayName: string;
	/** The icon FyneApp.toml names, if any, relative to root. */
	icon?: string;
	hasFyneToml: boolean;
}

/** Walks up from a file or folder to the nearest go.mod. */
export function findGoModUp(from: string): string | undefined {
	let dir = from;
	try {
		if (fs.statSync(dir).isFile()) {
			dir = path.dirname(dir);
		}
	} catch {
		return undefined;
	}
	for (;;) {
		if (fs.existsSync(path.join(dir, 'go.mod'))) {
			return dir;
		}
		const parent = path.dirname(dir);
		if (parent === dir) {
			return undefined;
		}
		dir = parent;
	}
}

/** Resolves which project a build command means: the one containing the
 * active file, else the single workspace folder, else a pick among them. */
export async function resolveProject(uri?: vscode.Uri): Promise<Project | undefined> {
	const candidates: string[] = [];
	const add = (root: string | undefined) => {
		if (root && !candidates.includes(root)) {
			candidates.push(root);
		}
	};

	if (uri?.fsPath) {
		const root = findGoModUp(uri.fsPath);
		if (root) return readProject(root);
		vscode.window.showErrorMessage(tr('Откройте папку проекта GoForms с файлом go.mod.', 'Open the project folder containing go.mod.'));
		return;
	}
	const active = vscode.window.activeTextEditor?.document.uri;
	if (active?.scheme === 'file') {
		add(findGoModUp(active.fsPath));
	}
	for (const folder of vscode.workspace.workspaceFolders ?? []) {
		add(findGoModUp(folder.uri.fsPath));
		// A workspace opened one level above the project, as a parent folder
		// of several apps, has the go.mod files one level down.
		try {
			for (const entry of fs.readdirSync(folder.uri.fsPath, { withFileTypes: true })) {
				if (entry.isDirectory() && fs.existsSync(path.join(folder.uri.fsPath, entry.name, 'go.mod'))) {
					add(path.join(folder.uri.fsPath, entry.name));
				}
			}
		} catch {
			// unreadable folder: nothing to add
		}
	}

	let root: string | undefined;
	if (candidates.length === 0) {
		vscode.window.showErrorMessage(tr('Откройте папку проекта GoForms с файлом go.mod.', 'GoForms: no go.mod found. Open a GoForms project folder first.'));
		return undefined;
	} else if (candidates.length === 1) {
		root = candidates[0];
	} else {
		const pick = await vscode.window.showQuickPick(
			candidates.map((c) => ({ label: path.basename(c), description: c, root: c })),
			{ title: tr('Выберите проект GoForms', 'GoForms: which project?') }
		);
		root = pick?.root;
	}
	if (!root) {
		return undefined;
	}
	return readProject(root);
}

export function readProject(root: string): Project {
	const goMod = fs.readFileSync(path.join(root, 'go.mod'), 'utf8');
	const module = /^module\s+(\S+)/m.exec(goMod)?.[1] ?? path.basename(root);
	const name = module.replace(/^"|"$/g, '').split('/').pop()?.replace(/[\\:*?"<>|]/g, '_') || 'app';
	if (name === '.' || name === '..') throw new Error(tr('Проверьте имя модуля в go.mod.', 'Check the module name in go.mod.'));

	const project: Project = {
		root,
		module,
		name,
		appId: `com.example.${name.replace(/[^A-Za-z0-9_]/g, '_')}`,
		displayName: name,
		hasFyneToml: false,
	};

	// FyneApp.toml is what the fyne CLI reads; the same values name the app
	// everywhere else too, so a project that has one is believed.
	const tomlPath = path.join(root, 'FyneApp.toml');
	if (fs.existsSync(tomlPath)) {
		project.hasFyneToml = true;
		const toml = fs.readFileSync(tomlPath, 'utf8');
		const get = (key: string) => new RegExp(`^\\s*${key}\\s*=\\s*"([^"]*)"`, 'm').exec(toml)?.[1];
		project.appId = get('ID') ?? project.appId;
		project.displayName = get('Name') ?? project.displayName;
		project.icon = get('Icon');
	}
	if (!project.icon && fs.existsSync(path.join(root, 'Icon.png'))) {
		project.icon = 'Icon.png';
	}
	return project;
}

// ---------------------------------------------------------------------------
// The terminal the build runs in
// ---------------------------------------------------------------------------

export interface Step {
	/** Printed before the command, e.g. "Compiling for js/wasm". */
	label: string;
	/** The program and its arguments, or a function doing the work here. */
	cmd?: string;
	args?: string[];
	cwd?: string;
	env?: NodeJS.ProcessEnv;
	run?: (write: (line: string) => void) => Promise<void>;
}

/** A pseudoterminal that runs steps one after another and shows their
 * output. One terminal per project is kept and reused, so repeated builds
 * do not pile up tabs. */
export class BuildTerminal implements vscode.Pseudoterminal {
	private readonly writeEmitter = new vscode.EventEmitter<string>();
	private readonly closeEmitter = new vscode.EventEmitter<number | void>();
	readonly onDidWrite = this.writeEmitter.event;
	readonly onDidClose = this.closeEmitter.event;

	private child: cp.ChildProcess | undefined;
	private opened = false;
	private active = false;
	private stopped = false;
	private buffered = '';

	open(): void {
		this.opened = true;
		if (this.buffered) this.writeEmitter.fire(this.buffered);
		this.buffered = '';
	}

	close(): void {
		this.opened = false;
		this.stopped = true;
		this.child?.kill();
	}

	handleInput(data: string): void {
		if (data === '\x03' && this.active) {
			this.stopped = true;
			this.child?.kill();
		}
	}

	write(text: string): void {
		const output = text.replace(/\r?\n/g, '\r\n');
		if (this.opened) this.writeEmitter.fire(output);
		else this.buffered = (this.buffered + output).slice(-65536);
	}

	// A second F5 while the form is open must never trigger a surprise
	// relaunch when the user eventually closes it.
	async run(title: string, steps: Step[]): Promise<boolean> {
		if (this.active) {
			void vscode.window.showInformationMessage(tr('Проект уже запущен или собирается. Нажмите Ctrl+C в терминале GoForms, чтобы остановить его.',
				'This project is running or building. Press Ctrl+C in the GoForms terminal to stop it.'));
			return false;
		}
		this.active = true;
		this.stopped = false;
		try { return await this.runNow(title, steps); }
		finally { this.active = false; }
	}

	private async runNow(title: string, steps: Step[]): Promise<boolean> {
		this.write(`\x1b[1m== ${title}\x1b[0m\n`);
		const started = Date.now();
		for (const step of steps) {
			if (this.stopped) return false;
			this.write(`\x1b[36m-- ${step.label}\x1b[0m\n`);
			try {
				if (step.run) {
					await step.run((line) => this.write(line + '\n'));
				} else if (step.cmd) {
					const code = await this.spawn(step);
					if (this.stopped) {
						this.write(tr('Остановлено.\n', 'Stopped.\n'));
						return false;
					}
					if (code !== 0) {
						this.write(`\x1b[31m${path.basename(step.cmd)} ${tr('завершился с кодом', 'exited with code')} ${code}\x1b[0m\n`);
						this.write(`\x1b[31m== ${title} ${tr('— ошибка', '— failed')}\x1b[0m\n\n`);
						return false;
					}
				}
			} catch (err) {
				this.write(`\x1b[31m${err instanceof Error ? err.message : String(err)}\x1b[0m\n`);
				this.write(`\x1b[31m== ${title} ${tr('— ошибка', '— failed')}\x1b[0m\n\n`);
				return false;
			}
		}
		const secs = ((Date.now() - started) / 1000).toFixed(1);
		this.write(`\x1b[32m== ${title} ${tr(`— готово за ${secs} с`, `— done in ${secs}s`)}\x1b[0m\n\n`);
		return true;
	}

	private spawn(step: Step): Promise<number> {
		const cmd = step.cmd as string;
		const args = step.args ?? [];
		this.write(`$ ${[cmd, ...args].map(quoteForDisplay).join(' ')}\n`);
		return new Promise((resolve, reject) => {
			const child = cp.spawn(cmd, args, {
				cwd: step.cwd,
				env: { ...process.env, ...step.env },
				stdio: ['ignore', 'pipe', 'pipe'],
				windowsHide: true,
			});
			this.child = child;
			child.stdout?.setEncoding('utf8').on('data', (text: string) => this.write(text));
			child.stderr?.setEncoding('utf8').on('data', (text: string) => this.write(text));
			child.on('error', (err) => {
				if (this.child === child) this.child = undefined;
				reject(err);
			});
			child.on('close', (code, signal) => {
				if (this.child === child) this.child = undefined;
				if (signal && !this.stopped) {
					this.write(tr(`Процесс остановлен (${signal}).\n`, `Stopped by ${signal}.\n`));
				}
				resolve(code ?? 1);
			});
		});
	}
}

function quoteForDisplay(s: string): string {
	return /[\s"']/.test(s) ? JSON.stringify(s) : s;
}

const terminals = new Map<string, { terminal: vscode.Terminal; pty: BuildTerminal }>();

/** Runs steps in the project's GoForms terminal - the one builds use - so
 * a command the extension runs on the user's behalf is shown, with its
 * output, the same way a build is. */
export function runInProjectTerminal(project: Project, title: string, steps: Step[]): Promise<boolean> {
	return terminalFor(project).run(title, steps);
}

function terminalFor(project: Project): BuildTerminal {
	const existing = terminals.get(project.root);
	if (existing && vscode.window.terminals.includes(existing.terminal)) {
		existing.terminal.show(true);
		return existing.pty;
	}
	const pty = new BuildTerminal();
	const terminal = vscode.window.createTerminal({ name: `GoForms: ${project.name}`, pty });
	terminals.set(project.root, { terminal, pty });
	terminal.show(true);
	return pty;
}

// ---------------------------------------------------------------------------
// Targets
// ---------------------------------------------------------------------------

/** The environment every Go build step runs under. GOFLAGS is cleared for
 * the same reason as in goTool.ts: a stray -mod=vendor from the user's shell
 * must not turn this into a different kind of build. */
export function goEnv(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
	const offline = vscode.workspace.getConfiguration('goforms').get<boolean>('build.offline') ?? false;
	const env: NodeJS.ProcessEnv = { GO111MODULE: 'on', GOFLAGS: '', ...extra };
	if (offline) {
		// With GOPROXY=off a module missing from the cache is an immediate
		// error naming it, instead of a download attempt that hangs.
		env.GOPROXY = 'off';
	}
	return env;
}

function buildDir(project: Project, target: Target): string {
	return path.join(project.root, 'build', target);
}

/** Download explicit requirements without rewriting the project's versions.
 * In offline mode the same command checks the local module cache. */
export async function prepareProject(project: Project): Promise<boolean> {
	const { go } = findGo();
	const env = goEnv();
	const offline = (env.GOPROXY ?? process.env.GOPROXY) === 'off';
	const ok = await terminalFor(project).run(tr(`Подготовка ${project.name}`, `Preparing ${project.name}`), [{
		label: offline ? tr('Проверка кеша модулей Go', 'Checking the Go module cache')
			: tr('Загрузка зависимостей проекта', 'Downloading project dependencies'),
		cmd: go, args: ['mod', 'download'], cwd: project.root, env,
	}]);
	if (ok) {
		void vscode.window.showInformationMessage(tr(`Зависимости ${project.name} готовы.`, `Dependencies for ${project.name} are ready.`));
	} else if (offline) {
		void vscode.window.showWarningMessage(tr('Проверьте вывод Go. Для загрузки недостающих модулей подключитесь к сети и отключите goforms.build.offline.',
			'Check the Go output. To fetch missing modules, connect to the internet and disable goforms.build.offline.'));
	}
	return ok;
}

function desktopSteps(project: Project, launch: boolean): Step[] {
	const { go } = findGo();
	const out = path.join(buildDir(project, 'desktop'), process.platform === 'win32' ? `${project.name}.exe` : project.name);
	fs.mkdirSync(path.dirname(out), { recursive: true });
	return [
		{ label: tr(`Компиляция для ${process.platform}`, `Compiling for ${process.platform}`), cmd: go, args: ['build', '-o', out, '.'], cwd: project.root, env: goEnv() },
		launch
			? { label: tr('Запуск приложения · Ctrl+C для остановки', 'Running · Ctrl+C to stop'), cmd: out, cwd: project.root }
			: { label: tr('Результат сборки', 'Output'), run: async (w) => w(out) },
	];
}

export async function buildDesktop(project: Project): Promise<boolean> {
	return terminalFor(project).run(tr(`Сборка ${project.name} для компьютера`, `Build ${project.name} for desktop`), desktopSteps(project, false));
}

/** Start the executable directly so Ctrl+C can stop the app itself on Windows. */
export async function runDesktop(project: Project): Promise<boolean> {
	return terminalFor(project).run(tr(`Запуск ${project.name}`, `Run ${project.name}`), desktopSteps(project, true));
}

/** Builds the WebAssembly bundle into build/wasm/: the .wasm, Go's own
 * wasm_exec.js, and a loader page. The page comes from the project's wasm/
 * folder when it has one (a new project does), else from the extension. */
export async function buildWasm(
	context: vscode.ExtensionContext,
	project: Project,
	// thenServe: offer to open the result. Off when the caller is about to
	// open it anyway, so a run does not ask a question it has answered.
	options: { thenServe?: boolean } = {},
): Promise<boolean> {
	const { go } = findGo();
	const outDir = buildDir(project, 'wasm');
	const wasmName = `${project.name}.wasm`;
	fs.mkdirSync(outDir, { recursive: true });

	const ok = await terminalFor(project).run(tr(`Сборка ${project.name} для браузера`, `Build ${project.name} for WebAssembly`), [
		{
			label: tr('Компиляция для js/wasm', 'Compiling for js/wasm'),
			cmd: go,
			// -s -w: no symbol table or DWARF, which is a third of the file the
			// browser would otherwise have to download.
			args: ['build', '-ldflags=-s -w', '-o', path.join(outDir, wasmName), '.'],
			cwd: project.root,
			env: goEnv({ GOOS: 'js', GOARCH: 'wasm', CGO_ENABLED: '0' }),
		},
		{
			label: tr('Подготовка веб-страницы', 'Assembling the page'),
			run: async (write) => {
				const wasmExec = findWasmExec();
				fs.copyFileSync(wasmExec.path, path.join(outDir, 'wasm_exec.js'));
				write(`wasm_exec.js <- ${wasmExec.path}`);

				// The project's own wasm/ folder is the page; the bundled one
				// is the fallback for a project created before there was one.
				const projectWeb = path.join(project.root, 'wasm');
				const source = fs.existsSync(path.join(projectWeb, 'index.html'))
					? projectWeb
					: path.join(context.extensionPath, 'templates', 'common', 'wasm');
				const tokens: Record<string, string> = {
					MODULE: project.name,
					APP_NAME: project.displayName,
					APP_ID: project.appId,
					WASM_FILE: wasmName,
				};
				for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
					if (!entry.isFile()) continue;
					const from = path.join(source, entry.name);
					const to = path.join(outDir, entry.name);
					if (/\.(html|css|js|json|webmanifest|txt)$/i.test(entry.name)) {
						let text = fs.readFileSync(from, 'utf8');
						for (const [k, v] of Object.entries(tokens)) {
							text = text.split(`{{${k}}}`).join(v);
						}
						fs.writeFileSync(to, text, 'utf8');
					} else {
						fs.copyFileSync(from, to);
					}
					write(`${entry.name} <- ${from}`);
				}
				if (project.icon && !fs.existsSync(path.join(outDir, 'icon.png'))) {
					const iconPath = path.join(project.root, project.icon);
					if (fs.existsSync(iconPath)) {
						fs.copyFileSync(iconPath, path.join(outDir, 'icon.png'));
						write(`icon.png <- ${iconPath}`);
					}
				}
				const size = fs.statSync(path.join(outDir, wasmName)).size;
				write(`${wasmName}: ${(size / 1024 / 1024).toFixed(1)} MB`);
				write(tr(`Папка сборки — ${outDir}`, `Output: ${outDir}`));
			},
		},
	]);

	if (ok && options.thenServe !== false) {
		void vscode.window.showInformationMessage(
			tr(`Приложение ${project.name} готово. Файлы лежат в build/wasm. Для запуска в браузере нужен локальный сервер.`, `WebAssembly build of ${project.name} is in build/wasm. A page loaded from disk cannot run it - browsers refuse .wasm over file:// - so it needs a server.`),
			tr('Запустить в браузере', 'Serve and open in browser')
		).then(choice => {
			if (choice) void serveWasm(context, project).catch(error => offerSetup(context, error));
		});
	}
	return ok;
}

/** Builds for the browser and opens the result, which is what "run" means
 * for a target that cannot be launched as a process. The desktop has had a
 * single Run since the beginning; this is the same thing one platform over. */
export async function runWasm(context: vscode.ExtensionContext, project: Project): Promise<boolean> {
	if (!(await buildWasm(context, project, { thenServe: false }))) {
		return false;
	}
	await serveWasm(context, project);
	return true;
}

/** Serves build/wasm on a local port and opens it. Offline by nature: it is
 * a static file server for a directory on this machine. */
export async function serveWasm(context: vscode.ExtensionContext, project: Project): Promise<void> {
	const dir = buildDir(project, 'wasm');
	if (!fs.existsSync(path.join(dir, 'index.html'))) {
		const choice = await vscode.window.showWarningMessage(
			tr(`Сначала соберите ${project.name} для браузера.`, `There is no WebAssembly build of ${project.name} yet.`),
			tr('Собрать', 'Build it')
		);
		if (choice) {
			await buildWasm(context, project);
		}
		return;
	}
	const url = await serveDirectory(dir);
	await vscode.env.openExternal(vscode.Uri.parse(url));
}

/** Packages an Android APK into build/android/ with the fyne CLI. */
export async function buildAndroid(context: vscode.ExtensionContext, project: Project): Promise<boolean> {
	let fyne: string;
	let ndk: string;
	try {
		fyne = findFyne().path;
		ndk = findNdk().path;
	} catch (err) {
		await offerSetup(context, err);
		return false;
	}

	const config = vscode.workspace.getConfiguration('goforms');
	const target = config.get<string>('android.target') || 'android/arm64';
	const outDir = buildDir(project, 'android');
	fs.mkdirSync(outDir, { recursive: true });

	// fyne package needs an id and an icon. A project with FyneApp.toml has
	// both there; an older one is given them on the command line, and a
	// placeholder icon if it has none at all - the CLI refuses to package
	// without one.
	const args = ['package', '--os', target];
	if (!project.hasFyneToml) {
		args.push('--app-id', project.appId, '--name', project.displayName);
	}
	let icon = project.icon ? path.join(project.root, project.icon) : undefined;
	if (!icon || !fs.existsSync(icon)) {
		icon = path.join(project.root, 'Icon.png');
		if (!fs.existsSync(icon)) {
			fs.copyFileSync(path.join(context.extensionPath, 'templates', 'common', 'Icon.png'), icon);
			vscode.window.showInformationMessage(
				tr(`В папку ${project.name} добавлен пример значка Icon.png. Замените его своим значком перед публикацией приложения для Android.`, `GoForms: wrote a placeholder Icon.png into ${project.name} - Android needs a launcher icon. Replace it with your own.`)
			);
		}
	}
	if (!project.hasFyneToml || !project.icon) {
		args.push('--icon', icon);
	}

	const startedAt = Date.now();
	const ok = await terminalFor(project).run(tr(`Сборка ${project.name} для Android (${target})`, `Build ${project.name} for Android (${target})`), [
		{
			label: tr(`Упаковка через ${fyne}`, `Packaging with ${fyne}`),
			cmd: fyne,
			args,
			cwd: project.root,
			env: goEnv({ ANDROID_NDK_HOME: ndk, ANDROID_NDK_ROOT: ndk, CGO_ENABLED: '1' }),
		},
		{
			label: tr('Поиск готового APK', 'Collecting the APK'),
			run: async (write) => {
				// fyne writes <name>.apk beside go.mod; anything that new is ours.
				const apks = fs
					.readdirSync(project.root)
					.filter((f) => f.toLowerCase().endsWith('.apk'))
					.map((f) => path.join(project.root, f))
					.filter((f) => fs.statSync(f).mtimeMs >= startedAt - 1000);
				if (apks.length === 0) {
					throw new Error(tr('Команда fyne package завершилась, но в папке проекта нет нового файла APK.', 'fyne package finished but no .apk appeared in the project folder.'));
				}
				for (const apk of apks) {
					const dest = path.join(outDir, path.basename(apk));
					fs.renameSync(apk, dest);
					const size = fs.statSync(dest).size;
					write(`${dest} (${(size / 1024 / 1024).toFixed(1)} MB)`);
				}
			},
		},
	]);

	if (ok) {
		const choice = await vscode.window.showInformationMessage(
			tr(`Приложение ${project.name} для Android готово. Файл APK лежит в build/android.`, `Android build of ${project.name} is in build/android.`),
			tr('Установить на устройство', 'Install on connected device')
		);
		if (choice) {
			await installAndroid(context, project);
		}
	}
	return ok;
}

/** `adb install -r` of the newest APK in build/android. */
export async function installAndroid(context: vscode.ExtensionContext, project: Project): Promise<boolean> {
	let adb: string;
	try {
		adb = findAdb().path;
	} catch (err) {
		await offerSetup(context, err);
		return false;
	}
	const dir = buildDir(project, 'android');
	const apks = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.apk')) : [];
	if (apks.length === 0) {
		vscode.window.showWarningMessage(tr(`Сначала соберите ${project.name} для Android.`, `There is no Android build of ${project.name} yet - build one first.`));
		return false;
	}
	apks.sort((a, b) => fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs);
	const apk = path.join(dir, apks[0]);
	return terminalFor(project).run(tr(`Установка ${path.basename(apk)}`, `Install ${path.basename(apk)}`), [
		{ label: tr('Подключённые устройства', 'Devices'), cmd: adb, args: ['devices'] },
		{ label: tr('Установка. На телефоне должна быть включена отладка по USB.', 'Installing (USB debugging must be enabled on the phone)'), cmd: adb, args: ['install', '-r', apk] },
	]);
}

// ---------------------------------------------------------------------------
// Setup guides
// ---------------------------------------------------------------------------

export type Guide = 'android' | 'fyne' | 'wasm';

/** Opens one of the bundled guides in the Markdown preview. They live in
 * docs/ inside the extension, so they open with no network - which is when
 * they are needed, since "download the NDK" is the one step that cannot be
 * done offline and the guide's job is to make it the only one. */
export async function openGuide(context: vscode.ExtensionContext, guide: Guide): Promise<void> {
	const lang = language() === 'ru' ? '.ru' : '';
	const candidates = [`setup-${guide}${lang}.md`, `setup-${guide}.md`];
	for (const name of candidates) {
		const uri = vscode.Uri.joinPath(context.extensionUri, 'docs', name);
		if (fs.existsSync(uri.fsPath)) {
			await vscode.commands.executeCommand('markdown.showPreview', uri);
			return;
		}
	}
	vscode.window.showErrorMessage(tr(`В расширении нет инструкции по настройке ${guide}.`, `GoForms: the ${guide} setup guide is missing from the extension.`));
}

/** Turns a missing tool into the choices that fix it: open the guide, or
 * point the setting at an install the search did not cover. */
async function offerSetup(context: vscode.ExtensionContext, err: unknown): Promise<void> {
	if (err instanceof GoNotFoundError) {
		vscode.window.showErrorMessage(err.message);
		return;
	}
	if (!(err instanceof ToolNotFoundError)) {
		vscode.window.showErrorMessage(`GoForms: ${err instanceof Error ? err.message : String(err)}`);
		return;
	}

	const guide: Guide = err.tool === 'fyne' ? 'fyne' : 'android';
	const setPath = err.tool === 'fyne' ? tr('Указать путь к fyne…', 'Set fyne path...') : err.tool === 'ndk' ? tr('Указать путь к NDK…', 'Set NDK path...') : undefined;
	const summary =
		err.tool === 'fyne'
			? tr('Редактор не нашёл утилиту fyne. Она нужна для сборки приложения под Android.', 'The fyne command-line tool is not installed (or not visible to the editor). It packages the Android app.')
			: err.tool === 'ndk'
				? tr('Редактор не нашёл Android NDK. В него входит компилятор для сборки приложения под Android.', 'The Android NDK is not installed (or not where the extension looks). It holds the compiler an Android build needs.')
				: tr('Редактор не нашёл adb. Эта утилита устанавливает APK на телефон.', 'adb is not installed (or not visible to the editor). It is how an APK gets onto a phone.');

	const choices = [tr('Открыть инструкцию', 'Open setup guide'), tr('Где искали?', 'Where did it look?')];
	if (setPath) {
		choices.splice(1, 0, setPath);
	}
	const choice = await vscode.window.showErrorMessage(`GoForms: ${summary}`, { modal: true }, ...choices);
	if (choice === tr('Открыть инструкцию', 'Open setup guide')) {
		await openGuide(context, guide);
	} else if (choice === tr('Где искали?', 'Where did it look?')) {
		const channel = vscode.window.createOutputChannel('GoForms');
		context.subscriptions.push(channel);
		channel.clear();
		channel.appendLine(err.message);
		channel.show(true);
	} else if (setPath && choice === setPath) {
		if (err.tool === 'fyne') {
			await setFynePath();
		} else {
			await setNdkPath();
		}
	}
}

export async function setNdkPath(): Promise<void> {
	const picked = await vscode.window.showOpenDialog({
		canSelectFolders: true,
		canSelectFiles: false,
		canSelectMany: false,
		title: tr('Выберите папку Android NDK с файлом source.properties и папкой toolchains', 'Select the Android NDK folder (the one containing source.properties and toolchains/)'),
	});
	if (!picked?.length) {
		return;
	}
	const chosen = picked[0].fsPath;
	if (!looksLikeNdk(chosen)) {
		const go = await vscode.window.showWarningMessage(
			tr(`В папке ${chosen} нет toolchains/llvm/prebuilt. Всё равно использовать её для NDK?`, `${chosen} does not look like an NDK root (no toolchains/llvm/prebuilt inside). Use it anyway?`),
			tr('Использовать', 'Use it'),
			tr('Отмена', 'Cancel')
		);
		if (go !== tr('Использовать', 'Use it')) {
			return;
		}
	}
	await vscode.workspace.getConfiguration('goforms').update('androidNdkPath', chosen, vscode.ConfigurationTarget.Global);
	vscode.window.showInformationMessage(tr(`Указана папка Android NDK — ${chosen}.`, `GoForms: Android NDK path set to ${chosen}.`));
}

export async function setFynePath(): Promise<void> {
	const picked = await vscode.window.showOpenDialog({
		canSelectFolders: false,
		canSelectFiles: true,
		canSelectMany: false,
		title: tr('Выберите исполняемый файл fyne', 'Select the fyne executable'),
	});
	if (!picked?.length) {
		return;
	}
	await vscode.workspace.getConfiguration('goforms').update('fynePath', picked[0].fsPath, vscode.ConfigurationTarget.Global);
	vscode.window.showInformationMessage(tr(`Выбран исполняемый файл fyne — ${picked[0].fsPath}.`, `GoForms: fyne path set to ${picked[0].fsPath}.`));
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

export function registerBuildCommands(context: vscode.ExtensionContext): void {
	const withProject = (fn: (p: Project) => Promise<unknown>) => async (uri?: vscode.Uri) => {
		try {
			const project = await resolveProject(uri);
			if (project) {
				await fn(project);
			}
		} catch (err) {
			await offerSetup(context, err);
		}
	};

	context.subscriptions.push(
		vscode.window.onDidCloseTerminal(terminal => {
			for (const [root, entry] of terminals) {
				if (entry.terminal === terminal) terminals.delete(root);
			}
		}),
		{ dispose() { for (const entry of terminals.values()) entry.terminal.dispose(); terminals.clear(); } },
		vscode.commands.registerCommand('goforms.prepareProject', withProject(prepareProject)),
		vscode.commands.registerCommand('goforms.build', withProject(async (project) => {
			const pick = await vscode.window.showQuickPick(
				[
					{ label: tr('$(device-desktop) Компьютер', '$(device-desktop) Desktop'), description: tr(`go build для ${process.platform}`, `go build for ${process.platform}`), target: 'desktop' as Target },
					{ label: '$(globe) WebAssembly', description: tr('Приложение js/wasm и страница для запуска', 'GOOS=js GOARCH=wasm, plus the loader page'), target: 'wasm' as Target },
					{ label: '$(device-mobile) Android', description: tr('Установочный файл APK. Нужен Android NDK', 'fyne package -os android (needs the NDK)'), target: 'android' as Target },
				],
				{ title: tr(`Для какой платформы собрать ${project.name}?`, `GoForms: build ${project.name} for...`) }
			);
			if (!pick) return;
			await buildFor(context, project, pick.target);
		})),
		vscode.commands.registerCommand('goforms.buildDesktop', withProject((p) => buildDesktop(p))),
		vscode.commands.registerCommand('goforms.runDesktop', withProject((p) => runDesktop(p))),
		vscode.commands.registerCommand('goforms.buildWasm', withProject((p) => buildWasm(context, p))),
		vscode.commands.registerCommand('goforms.serveWasm', withProject((p) => serveWasm(context, p))),
		vscode.commands.registerCommand('goforms.runWasm', withProject((p) => runWasm(context, p))),
		vscode.commands.registerCommand('goforms.stopServing', () => {
			const stopped = stopAllServers();
			vscode.window.showInformationMessage(
				stopped === 0
					? tr('Нет запущенных серверов WebAssembly.', 'GoForms: no WebAssembly server is running.')
					: tr(`Серверов остановлено — ${stopped}.`, `Servers stopped: ${stopped}.`)
			);
		}),
		vscode.commands.registerCommand('goforms.buildAndroid', withProject((p) => buildAndroid(context, p))),
		vscode.commands.registerCommand('goforms.installAndroid', withProject((p) => installAndroid(context, p))),
		vscode.commands.registerCommand('goforms.setAndroidNdkPath', () => setNdkPath()),
		vscode.commands.registerCommand('goforms.setFynePath', () => setFynePath()),
		vscode.commands.registerCommand('goforms.openSetupGuide', async (guide?: Guide) => {
			if (!guide) {
				const pick = await vscode.window.showQuickPick(
					[
						{ label: tr('Android, NDK и утилита fyne', 'Android: NDK and fyne CLI'), guide: 'android' as Guide },
						{ label: tr('Утилита fyne', 'fyne CLI'), guide: 'fyne' as Guide },
						{ label: 'WebAssembly', guide: 'wasm' as Guide },
					],
					{ title: tr('Выберите инструкцию по настройке', 'GoForms: which setup guide?') }
				);
				if (!pick) return;
				guide = pick.guide;
			}
			await openGuide(context, guide);
		})
	);
}

export function buildFor(context: vscode.ExtensionContext, project: Project, target: Target): Promise<boolean> {
	switch (target) {
		case 'desktop':
			return buildDesktop(project);
		case 'wasm':
			return buildWasm(context, project);
		case 'android':
			return buildAndroid(context, project);
	}
}
