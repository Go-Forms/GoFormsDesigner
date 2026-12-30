// scaffold.ts - shared helpers for the project/form scaffolding commands
// (goforms.createProject, goforms.newForm, goforms.setFrameworkPath).
//
// This is plain Node file-system work: template files under ../templates
// are copied to a target location with a handful of `{{TOKEN}}` markers
// substituted. No dependency on goTool.ts / the bundled Go CLI is needed
// here - scaffolding is just text-templated file copying.
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { tr, language } from './i18n';
import { localizeTemplate } from './templateText';

/** Tokens substituted into template files at copy time.
 *
 * REPLACE_BLOCK is the whole `replace ... => ...` line including its
 * surrounding blank line, or empty when using the published module. */
export interface TemplateTokens {
	MODULE: string;
	/** Reverse-DNS application id, for FyneApp.toml and the Android package. */
	APP_ID: string;
	/** The name shown on a launcher or a browser tab. */
	APP_NAME: string;
	REPLACE_BLOCK: string;
	/** The line main() calls to apply a theme, or empty for the default look. */
	THEME_CALL: string;
	/** The body of the goforms.Theme literal in the styles file. */
	THEME_BODY: string;
}

function substitute(content: string, tokens: TemplateTokens): string {
	let out = content;
	for (const [key, value] of Object.entries(tokens)) {
		out = out.split(`{{${key}}}`).join(value);
	}
	return out;
}

/** One entry of the Create New Project picker. `template` names a folder
 * under templates/; templates/common is copied under every one of them. */
export interface ProjectTemplate extends vscode.QuickPickItem {
	template: 'empty' | 'example' | 'participants' | 'android' | 'web';
}

export function projectTemplates(): ProjectTemplate[] {
	return [
		{ label: tr('Пустая форма', 'Empty project'), description: tr('Чистый проект с одной формой', 'Minimal GoForms app with a single blank form'), template: 'empty' },
		{ label: tr('Готовый пример', 'Example project'), description: tr('Две формы, таймер, список и обработчики', 'Sample forms + most of the control catalog wired up'), template: 'example' },
		{
			label: tr('Участники соревнования', 'Contest participants'),
			description: tr('Таблица, фильтр, карточка записи и файлы CSV', 'Grid, search, entry form and CSV import/export'),
			detail: tr('Готовое приложение с проверкой данных, сортировкой и обработкой Enter и Esc.', 'A complete app with validation, sorting and Enter/Escape handling.'),
			template: 'participants',
		},
		{
			label: tr('Приложение Android', 'Android app'),
			description: tr('Форма для телефона и список дел', 'A phone-sized main form, FyneApp.toml and the Android build task ready'),
			detail: tr('Для сборки нужны утилита fyne и Android NDK. Инструкция входит в расширение.', 'Builds with GoForms: Build for Android (needs the fyne CLI and the NDK - the setup guide is bundled).'),
			template: 'android',
		},
		{
			label: tr('Приложение для браузера', 'Web app (WebAssembly)'),
			description: tr('Список дел и страница загрузки WebAssembly', 'A main form that fills the browser tab, with the loader page in wasm/'),
			detail: tr('Для сборки WebAssembly нужен только Go.', 'Builds with GoForms: Build for WebAssembly; only Go is needed.'),
			template: 'web',
		},
	];
}

/** Template files that are copied byte for byte rather than substituted. */
const binaryExtensions = new Set(['.png', '.ico', '.jpg', '.jpeg', '.gif', '.woff', '.woff2', '.ttf']);


/** One of the looks offered when a project is created.
 *
 * `body` is the literal the styles file starts from. It is a starting point,
 * not a fixed set: the editor can add or remove any field afterwards, and a
 * field left out keeps Fyne's default for it. */
export interface ThemeChoice {
	label: string;
	description: string;
	detail: string;
	/** false for the look you get by writing no theme at all. */
	styles: boolean;
	body?: string;
}

export function themeChoices(): ThemeChoice[] {
	return [
		{
			label: tr('Системная тема', 'Default look'),
			description: tr('без файла стилей', 'no styles file'),
			detail: tr('Следует настройкам оформления операционной системы.', "Fyne's own theme, which follows the operating system's light/dark setting."),
			styles: false,
		},
		{
			label: tr('Светлая', 'Light'),
			description: tr('редактируется в <project>-styles.go', '<project>-styles.go, editable'),
			detail: tr('Светлое оформление для начала работы.', 'A plain light scheme to start from.'),
			styles: true,
			body: [
				'\t\tName:            "Light",',
				'\t\tBackground:      goforms.RGB(0xF5, 0xF5, 0xF7),',
				'\t\tForeground:      goforms.RGB(0x1A, 0x1A, 0x1E),',
				'\t\tPrimary:         goforms.RGB(0x2E, 0x7D, 0xE0),',
				'\t\tInputBackground: goforms.RGB(0xFF, 0xFF, 0xFF),',
				'\t\tButtonColor:     goforms.RGB(0xE4, 0xE6, 0xEB),',
				'\t\tBorder:          goforms.RGB(0xC2, 0xC6, 0xCE),',
				'\t\tPlaceholder:     goforms.RGB(0x8A, 0x8F, 0x98),',
				'',
			].join('\n'),
		},
		{
			label: tr('Тёмная', 'Dark'),
			description: tr('редактируется в <project>-styles.go', '<project>-styles.go, editable'),
			detail: tr('Тёмное оформление для начала работы.', 'A plain dark scheme to start from.'),
			styles: true,
			body: [
				'\t\tName:            "Dark",',
				'\t\tDark:            true,',
				'\t\tBackground:      goforms.RGB(0x1E, 0x1F, 0x22),',
				'\t\tForeground:      goforms.RGB(0xE6, 0xE7, 0xEA),',
				'\t\tPrimary:         goforms.RGB(0x4C, 0x97, 0xFF),',
				'\t\tInputBackground: goforms.RGB(0x2A, 0x2C, 0x31),',
				'\t\tButtonColor:     goforms.RGB(0x34, 0x37, 0x3D),',
				'\t\tBorder:          goforms.RGB(0x4A, 0x4E, 0x56),',
				'\t\tPlaceholder:     goforms.RGB(0x8A, 0x8F, 0x98),',
				'',
			].join('\n'),
		},
		{
			label: tr('Своя тема', 'Empty theme'),
			description: tr('пустой файл <project>-styles.go', '<project>-styles.go, nothing set'),
			detail: tr('Выберите цвета в редакторе темы.', 'A styles file with no fields, so every choice is yours and the editor starts blank.'),
			styles: true,
			body: '',
		},
	];
}

/** tokensFor turns a theme choice into the two substitutions the templates
 * need. A project with no styles file gets no call in main() rather than a
 * commented-out one: dead code in a generated file is something to delete,
 * not something to read. */
export function themeTokens(choice: ThemeChoice): Pick<TemplateTokens, 'THEME_CALL' | 'THEME_BODY'> {
	if (!choice.styles) {
		return { THEME_CALL: '', THEME_BODY: '' };
	}
	return {
		THEME_CALL: '\tgoforms.SetTheme(Theme())\n',
		THEME_BODY: choice.body ?? '',
	};
}

/** Recursively copies every file under srcDir into destDir, substituting the
 * `{{TOKEN}}` markers in each file's content *and* in its name - the styles
 * file is called `{{MODULE}}-styles.go`, so the name carries a token like the
 * content does.
 *
 * Template files are plain text (Go source, go.mod, README.md) except the
 * icon and the like, which are copied as they are. */
export async function copyTemplateFile(
	srcPath: string,
	destPath: string,
	tokens: Partial<TemplateTokens>,
): Promise<void> {
	const content = await fs.readFile(srcPath, 'utf8');
	await fs.mkdir(path.dirname(destPath), { recursive: true });
	await fs.writeFile(destPath, substitute(localizeTemplate(path.basename(srcPath), content), tokens as TemplateTokens), { encoding: 'utf8', flag: 'wx' });
}

export async function copyTemplateDir(srcDir: string, destDir: string, tokens: TemplateTokens): Promise<void> {
	await fs.mkdir(destDir, { recursive: true });
	const entries = await fs.readdir(srcDir, { withFileTypes: true });
	// Keep just the selected language in newly created projects. For
	// multi-line text and datasets an alternate source is easier to audit
	// than translating arbitrary strings in user data.
	const localized = new Map<string, string>();
	if (language() === 'ru') {
		for (const { name } of entries) {
			if (/\.ru\.(md|csv)$/.test(name)) localized.set(name.replace(/\.ru\./, '.'), name);
		}
	}
	for (const entry of entries) {
		if (/\.ru\.(md|csv)$/.test(entry.name)) continue;
		const srcPath = path.join(srcDir, localized.get(entry.name) || entry.name);
		const destPath = path.join(destDir, substitute(entry.name, tokens));
		if (entry.isDirectory()) {
			await copyTemplateDir(srcPath, destPath, tokens);
		} else if (binaryExtensions.has(path.extname(entry.name).toLowerCase())) {
			await fs.copyFile(srcPath, destPath);
		} else {
			const content = await fs.readFile(srcPath, 'utf8');
			await fs.writeFile(destPath, substitute(localizeTemplate(entry.name, content), tokens), { encoding: 'utf8', flag: 'wx' });
		}
	}
}

export interface NewProject {
	template: ProjectTemplate['template'];
	name: string;
	parent: string;
	theme: ThemeChoice;
	framework?: string;
}

export const GOFORMS_MODULE = 'github.com/Go-Forms/GoForms';

/** Both the quick path and the advanced wizard publish a complete tree.
 * An interrupted copy is kept out of the user's chosen destination. */
export async function scaffoldProject(templateRoot: string, options: NewProject): Promise<string> {
	const { template, name, parent, theme, framework } = options;
	const error = validateModuleName(name);
	if (error) throw new Error(error);
	if (framework && (template === 'participants' || template === 'example') &&
		!pathExists(path.join(framework, 'form_keys.go'))) {
		throw new Error(tr(
			'Для этого шаблона нужна версия GoForms с поддержкой кнопок Enter и Esc. Обновите локальную библиотеку до v0.5.0 или выберите опубликованную версию.',
			'This template uses Enter and Escape buttons. Update your local GoForms checkout to v0.5.0 or choose the published module.'
		));
	}
	const dest = path.resolve(parent, name);
	if (pathExists(dest)) throw new Error(tr(`Папка ${dest} уже существует.`, `Folder ${dest} already exists.`));
	const tokens: TemplateTokens = {
		MODULE: name, APP_NAME: name, APP_ID: 'com.example.' + name.replace(/-/g, '_').toLowerCase(),
		REPLACE_BLOCK: framework ? `\nreplace ${GOFORMS_MODULE} => ${computeReplacePath(dest, framework)}\n` : '',
		...themeTokens(theme),
	};
	const stage = await fs.mkdtemp(path.join(parent, '.goforms-'));
	try {
		await copyTemplateDir(path.join(templateRoot, 'common'), stage, tokens);
		await copyTemplateDir(path.join(templateRoot, template), stage, tokens);
		if (theme.styles) await copyTemplateDir(path.join(templateRoot, 'styles'), stage, tokens);
		if (framework) {
			// A checkout may need different versions of Fyne and its transitive
			// dependencies. Seed those from the actual library for offline builds.
			const mod = await fs.readFile(path.join(framework, 'go.mod'), 'utf8');
			const requires = mod.match(/^require[ \t]+(?:\([\s\S]*?^\)|[^\r\n]+)/gm);
			if (requires) {
				const base = await fs.readFile(path.join(stage, 'go.mod'), 'utf8');
				const browser = /^replace github\.com\/fyne-io\/glfw-js[^\r\n]+/m.exec(base)?.[0];
				const lines = [`module ${name}`, /^go [^\r\n]+/m.exec(mod)?.[0] ?? 'go 1.23.0',
					`require ${GOFORMS_MODULE} v0.0.0`, tokens.REPLACE_BLOCK.trim(), ...requires];
				if (browser) lines.push(browser);
				await fs.writeFile(path.join(stage, 'go.mod'), lines.join('\n\n') + '\n', 'utf8');
				const localSum = path.join(framework, 'go.sum');
				if (pathExists(localSum)) {
					const sumFile = path.join(stage, 'go.sum');
					const sums = (await fs.readFile(localSum, 'utf8')).split(/\r?\n/);
					const browserSums = (await fs.readFile(sumFile, 'utf8')).split(/\r?\n/).filter(s => s.startsWith('github.com/Go-Forms/glfw-js '));
					const unique = new Set([...sums, ...browserSums].filter(Boolean));
					await fs.writeFile(sumFile, [...unique].sort().join('\n') + '\n', 'utf8');
				}
			}
		}
		if (pathExists(dest)) throw new Error(tr(`Папка ${dest} уже существует.`, `Folder ${dest} already exists.`));
		await fs.rename(stage, dest);
		return dest;
	} catch (err) {
		await fs.rm(stage, { recursive: true, force: true, maxRetries: 3 });
		throw err;
	}
}

function reserved(name: string): boolean {
	return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name);
}

export function validateModuleName(name: string): string | undefined {
	if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) {
		return tr('Начните с латинской буквы. Допустимы цифры, дефис и знак _. Пример — MyApp.',
			'Start with a letter. Use English letters, digits, hyphens and underscores, for example MyApp.');
	}
	if (reserved(name)) return tr('Это имя зарезервировано в Windows.', 'This name is reserved on Windows.');
	return undefined;
}

export function validateGoIdentifier(name: string): string | undefined {
	if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) {
		return tr('Начните с латинской буквы. Допустимы цифры и знак _. Пример — SettingsForm.',
			'Use letters, digits and underscores. Start with a letter, for example SettingsForm.');
	}
	if (reserved(name)) return tr('Это имя зарезервировано в Windows.', 'This name is reserved on Windows.');
	if (/^(break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var|main)$/i.test(name)) {
		return tr('Выберите другое имя. В нижнем регистре оно не подходит для пакета Go.', 'Choose a name that also works as a lowercase Go package.');
	}
	return undefined;
}

export async function isGoFormsCheckout(dir: string): Promise<boolean> {
	try {
		const content = await fs.readFile(path.join(dir, 'go.mod'), 'utf8');
		return /^module[ \t]+"?(?:github\.com\/Go-Forms\/GoForms|goforms)"?[ \t]*(?:\/\/[^\n]*)?\r?$/m.test(content);
	} catch {
		return false;
	}
}

/** Resolves a local GoForms checkout, for the projects that opt into building
 * against one instead of the published module.
 *
 * Order of preference:
 *   1. The `goforms.frameworkPath` setting, if set and it looks valid.
 *   2. A handful of generic candidate locations near the chosen parent
 *      folder (e.g. a sibling folder literally named "GoForms").
 *   3. Prompt the user with a folder picker, then persist their choice to
 *      the setting (Global scope) so they aren't asked again.
 *
 * Returns undefined if the user cancels the picker. */
export async function resolveFrameworkPath(parentFolder: string): Promise<string | undefined> {
	const config = vscode.workspace.getConfiguration('goforms');
	const configured = config.get<string>('frameworkPath');
	if (configured && configured.trim()) {
		if (await isGoFormsCheckout(configured)) {
			return configured;
		}
		// Configured but doesn't look right (moved/typo'd) - fall through to
		// auto-detect / re-prompt rather than silently using a bad path.
	}

	const candidates = [
		path.join(parentFolder, 'GoForms'),
		path.join(path.dirname(parentFolder), 'GoForms'),
	];
	for (const candidate of candidates) {
		if (await isGoFormsCheckout(candidate)) {
			await config.update('frameworkPath', candidate, vscode.ConfigurationTarget.Global);
			return candidate;
		}
	}

	const picked = await vscode.window.showOpenDialog({
		canSelectFolders: true,
		canSelectFiles: false,
		canSelectMany: false,
		title: tr('Выберите папку GoForms с файлом go.mod', 'Select your GoForms framework folder (containing go.mod)'),
	});
	if (!picked || picked.length === 0) {
		return undefined;
	}
	const chosen = picked[0].fsPath;
	if (!await isGoFormsCheckout(chosen)) {
		void vscode.window.showErrorMessage(tr('В выбранной папке нет модуля GoForms. Проверьте go.mod.', 'This folder does not contain a GoForms module. Check go.mod.'));
		return;
	}
	await config.update('frameworkPath', chosen, vscode.ConfigurationTarget.Global);
	return chosen;
}

/** Computes the value to put after `replace goforms => ` in a new project's
 * go.mod: a relative path (Go module replace directives always use forward
 * slashes, even on Windows) from the new project's go.mod location (the
 * project root) to the framework checkout. */
export function computeReplacePath(projectRoot: string, frameworkPath: string): string {
	const api = /^[A-Za-z]:[\\/]/.test(projectRoot) ? path.win32 : path;
	let rel = api.relative(projectRoot, frameworkPath) || '.';
	if (!api.isAbsolute(rel) && !/^\.\.?(?:[\\/]|$)/.test(rel)) rel = './' + rel;
	rel = rel.split(api.sep).join('/');
	return /[\s"`]/.test(rel) ? JSON.stringify(rel) : rel;
}

export function pathExists(p: string): boolean {
	return fsSync.existsSync(p);
}

/** The hand-written half of the partial-class split. It lives here rather
 * than next to `New Form` because two commands write it: creating a form, and
 * `GoForms: View Code` on a form whose code-behind was never written (a file
 * generated by an older release, or deleted). */
export function generateLogicFile(formName: string, packageName: string): string {
	return `package ${packageName}

// ${formName}.go is the hand-written half of the partial-class split: event
// handlers and business logic go here. Layout lives in ${formName}-designer.go.
`;
}
