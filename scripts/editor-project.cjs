'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const manifest = require('../package.json');
const root = path.resolve(__dirname, '..');
const parent = process.env.GOFORMS_EDITOR_TEST_ROOT;
assert.ok(parent && path.basename(parent).startsWith('goforms-editor-'));
const installed = path.join(parent, 'extensions', manifest.publisher + '.' + manifest.name + '-' + manifest.version);
assert.ok(fs.existsSync(path.join(installed, 'package.json')));
const script = path.join(parent, 'create.cjs');
esbuild.buildSync({
	entryPoints: [path.join(root, 'src/scaffold.ts')], bundle: true, outfile: script, platform: 'node',
	alias: { vscode: path.join(root, 'testlib/vscodeShim.js') },
});
const sc = require(script);
sc.scaffoldProject(path.join(installed, 'templates'), {
	template: process.env.GOFORMS_EDITOR_ANDROID === 'yes' ? 'android' : 'empty',
	name: 'GoFormsSmoke', parent, theme: sc.themeChoices()[1],
}).then(project => {
	const mod = fs.readFileSync(path.join(project, 'go.mod'), 'utf8');
	assert.doesNotMatch(mod, /replace\s+github\.com\/Go-Forms\/GoForms\b/);
	const version = /github\.com\/Go-Forms\/GoForms\s+(v[\w.+-]+)/.exec(mod)?.[1];
	assert.ok(version, 'Missing GoForms version');
	assert.ok(fs.readFileSync(path.join(project, 'go.sum'), 'utf8').includes('github.com/Go-Forms/GoForms ' + version + ' h1:'));
	console.log('New project · published GoForms ' + version);
}).catch(error => { console.error(error); process.exitCode = 1; });
