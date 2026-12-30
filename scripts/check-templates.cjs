'use strict';
// Render real extension templates, compile them without changing go.mod or
// go.sum, and check that all can be opened by the packaged helper source.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const esbuild = require('esbuild');

const { checkSnippets } = require('./check-snippets.cjs');
const { compileReference } = require('./generate-reference.cjs');
const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'GoForms проекты '));
const helper = path.join(dir, process.platform === 'win32' ? 'designer.exe' : 'designer');
const go = (cwd, args, env = {}) => execFileSync('go', args, {
	cwd, windowsHide: true, stdio: 'inherit', env: { ...process.env, GOWORK: 'off', GOFLAGS: '', ...env },
});

async function run() {
	const script = path.join(dir, 'scaffold.cjs');
	esbuild.buildSync({ entryPoints: [path.join(root, 'src/scaffold.ts')], bundle: true, outfile: script, platform: 'node',
		alias: { vscode: path.join(root, 'testlib/vscodeShim.js') } });
	const sc = require(script);
	const { settings } = require('../testlib/vscodeShim.js');
	go(path.join(root, 'tool'), ['build', '-o', helper, '.'], { GOPROXY: 'off' });
	// Exercise all five project types in both languages and all four theme choices.
	const scenarios = ['ru', 'en'].flatMap(language =>
		['empty', 'example', 'participants', 'android', 'web'].map((template, i) =>
			[template, language, (i + (language === 'ru' ? 0 : 2)) % 4]));
	const local = process.env.GOFORMS_DIR && path.resolve(process.env.GOFORMS_DIR);
	if (process.argv.includes('--local-only')) {
		assert(local, 'Set GOFORMS_DIR for --local-only');
		for (const scenario of scenarios) scenario.push(local);
	} else if (local) {
		scenarios.push(['example', 'en', 0, local], ['participants', 'ru', 1, local]);
	}
	const legacy = path.join(dir, 'old GoForms');
	fs.mkdirSync(legacy);
	fs.writeFileSync(path.join(legacy, 'go.mod'), 'module github.com/Go-Forms/GoForms\n\ngo 1.23.0\n');
	const legacyProject = { framework: legacy, parent: dir, name: 'TooOld', theme: sc.themeChoices()[0] };
	for (const template of ['example', 'participants']) {
		await assert.rejects(sc.scaffoldProject(path.join(root, 'templates'), { ...legacyProject, template }), /v0\.5\.0/);
		assert.ok(!fs.existsSync(path.join(dir, legacyProject.name)), 'do not leave a broken project');
	}
	for (const [template, language, style, framework] of scenarios) {
		settings.set('goforms.language', language);
		const name = 'MyApp_' + template + '_' + language + (framework ? '_local' : '');
		const dest = await sc.scaffoldProject(path.join(root, 'templates'), {
			template, parent: dir, name, theme: sc.themeChoices()[style], framework,
		});
		const main = path.join(dest, 'Forms', 'MainForm', 'MainForm-designer.go');
		const read = file => fs.readFileSync(path.join(dest, file), 'utf8');
		const parse = () => JSON.parse(execFileSync(helper, ['parse', main], { windowsHide: true }));
		const model = parse();
		const manual = read('README.md');
		if (!framework) {
			const mod = read('go.mod');
			assert.doesNotMatch(mod, /replace\s+github\.com\/Go-Forms\/GoForms\b/);
			const version = /github\.com\/Go-Forms\/GoForms\s+(v[\w.+-]+)/.exec(mod)?.[1];
			assert.ok(version, 'Missing GoForms version');
			assert.ok(read('go.sum').includes('github.com/Go-Forms/GoForms ' + version + ' h1:'));
			go(dest, ['mod', 'tidy', '-diff']);
		}
		assert.ok(manual.includes('# ' + name) && manual.includes(language === 'ru' ? 'Сборка и справка' : 'Build and help'));
		assert.ok(!fs.existsSync(path.join(dest, 'README.ru.md')));
		assert.doesNotMatch(manual, /\{\{[A-Z_]+\}\}/);
		assert.ok(model.formWidth > 0 && model.formHeight > 0);
		if (template === 'empty') {
			assert.equal((model.controls || []).length, 0);
			if (language === 'ru') {
				compileReference(dest, helper);
				checkSnippets(dest);
			}
			const add = [{ op: 'add', type: 'Button', id: 'button1', x: 16, y: 16, w: 90, h: 30, text: 'Привет!' }];
			execFileSync(helper, ['apply', main], { windowsHide: true, input: JSON.stringify(add) });
			assert.equal(parse().controls[0].text, 'Привет!');
			execFileSync(helper, ['apply', main], { windowsHide: true, input: JSON.stringify([
				{ op: 'setProp', prop: 'acceptButton', value: 'button1' },
				{ op: 'setProp', prop: 'keyPreview', value: 'true' },
			]) });
			assert.equal(parse().formProps.acceptButton, 'button1');
		}
		if (template === 'participants') {
			const folder = path.dirname(main);
			assert.equal(model.controls.length, 19);
			assert.ok(model.controls.every(c => c.supported), 'every participant control must be editable');
			const columns = model.controls.find(c => c.id === 'grid').columns;
			assert.equal(columns.length, 4);
			assert.deepEqual(columns.map(c => c.dataPropertyName), ['ID', 'Name', 'Team', 'Score']);
			assert.ok(read('Forms/MainForm/MainForm-designer.go').includes(language === 'ru' ? '"Баллы"' : '"Points"'));
			assert.equal(model.controls.find(c => c.id === 'btnOpen').events.Click, 'btnOpen_Click');
			assert.equal(model.controls.find(c => c.id === 'btnSave').text, language === 'ru' ? 'Сохранить' : 'Save');
			assert.ok(read('Forms/MainForm/participants.csv').startsWith(language === 'ru' ? 'Номер;' : 'ID;'));
			assert(!fs.existsSync(path.join(folder, 'participants.ru.csv')));
			const ops = [{ op: 'rename', id: 'btnOpen', value: 'btnImport' }];
			execFileSync(helper, ['apply', main], { windowsHide: true, input: JSON.stringify(ops) });
			assert.ok(read('Forms/MainForm/files.go').includes('btnImport_Click('));
			for (const file of ['main_test.go', 'model_test.go']) {
				fs.copyFileSync(path.join(root, 'test/participants', file), path.join(folder, file));
			}
			go(dest, ['test', '-tags', 'ci', '-count=1', '-mod=readonly', './Forms/MainForm'], { CGO_ENABLED: '0' });
		}
		if (template === 'example' && framework) compileReference(dest, helper);
		if (template === 'example') {
			assert.ok(read(main.slice(dest.length + 1)).includes(language === 'ru' ? 'Привет!' : 'Hello!'));
			for (const name of ['lblName', 'mainMenu', 'fruitMenu', 'picLogo']) {
				assert.ok(model.controls.some(c => c.id === name), 'missing designer field ' + name);
			}
			assert.equal(model.controls.find(c => c.id === 'mainMenu').collection[0].text, language === 'ru' ? 'Файл' : 'File');
			assert.ok(read('Forms/AboutForm/AboutForm-designer.go').includes(language === 'ru' ? 'О программе' : 'About '));
			const ops = [{ op: 'rename', id: 'btnGreet', value: 'btnHello' }];
			execFileSync(helper, ['apply', main], { windowsHide: true, input: JSON.stringify(ops) });
			assert.ok(read('Forms/MainForm/MainForm.go').includes('btnHello_Click('));
			assert.equal(parse().formProps.acceptButton, 'btnHello');
			assert.ok(parse().controls.find(c => c.id === 'btnHello').events.Click === 'btnHello_Click');
		}
		const mod = read('go.mod'), sum = read('go.sum');
		console.log(`Checking ${name} / ${language} / ${sc.themeChoices()[style].label}`);
		go(dest, ['build', '-mod=readonly', '-o', path.join(dir, 'sample.wasm'), '.'], { GOARCH: 'wasm', GOOS: 'js', CGO_ENABLED: '0' });
		if (process.argv.includes('--desktop') && ['empty', 'example', 'participants'].includes(template)) {
			go(dest, ['build', '-mod=readonly', '-o', path.join(dir, 'sample.exe'), '.'], { CGO_ENABLED: '1' });
		}
		assert.equal(read('go.mod'), mod, 'the first build changed go.mod');
		assert.equal(read('go.sum'), sum, 'the first build changed go.sum');
	}
}

run().catch(err => { console.error(err); process.exitCode = 1; })
	.finally(() => fs.promises.rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
