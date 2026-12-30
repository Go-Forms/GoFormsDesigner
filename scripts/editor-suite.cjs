'use strict';
// Run in a VS Code extension test host against the installed .vsix.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vscode = require('vscode');
const manifest = require('../package.json');

async function until(condition, message, timeout = 20000) {
	const stop = Date.now() + timeout;
	while (!condition()) {
		if (Date.now() > stop) throw new Error(message);
		await new Promise(resolve => setTimeout(resolve, 70));
	}
}

exports.run = async function run() {
	const tmp = process.env.GOFORMS_EDITOR_TEST_ROOT;
	assert.ok(tmp && path.basename(tmp).startsWith('goforms-editor-'), 'Use the isolated editor test runner');
	const app = path.join(tmp, 'GoFormsSmoke');
	assert.equal(path.relative(vscode.workspace.workspaceFolders[0].uri.fsPath, app), '');
	const name = manifest.publisher + '.' + manifest.name;
	const log = line => fs.appendFileSync(path.join(tmp, 'result.log'), line + '\n');
	try {
		const ext = vscode.extensions.getExtension(name);
		assert.ok(ext, 'VSIX was not installed');
		assert.equal(ext.packageJSON.version, manifest.version);
		assert.equal(path.relative(path.dirname(ext.extensionPath), path.join(tmp, 'extensions')), '');
		await ext.activate();
		const available = await vscode.commands.getCommands(true);
		for (const { command } of manifest.contributes.commands) assert.ok(available.includes(command), command);
		assert.equal(vscode.workspace.getConfiguration('goforms').get('language'), 'ru');
		log(`VS Code ${vscode.version} / ${name} ${manifest.version} / ${manifest.contributes.commands.length} commands / RU`);
		const cmd = (name, uri) => vscode.commands.executeCommand('goforms.' + name, uri);
		const d = vscode.Uri.file(path.join(app, 'Forms', 'MainForm', 'MainForm-designer.go'));
		const text = vscode.Uri.file(path.join(app, 'Forms', 'MainForm', 'MainForm.go'));
		const current = () => vscode.window.tabGroups.activeTabGroup.activeTab?.input;
		const isDesigner = () => current()?.viewType === 'goforms.designer';
		await cmd('openDesigner', d);
		await until(isDesigner, 'The form did not open');
		const helper = path.join(tmp, 'profile', 'User', 'globalStorage', name,
			'goformsdesigner-' + manifest.version + (process.platform === 'win32' ? '.exe' : ''));
		await until(() => fs.existsSync(helper), 'Webview did not start the Go helper', 90000);
		log('Designer, webview and first-run Go build OK');
		await cmd('openHelp', 'Button');
		await until(() => /markdown/i.test(current()?.viewType ?? ''), 'The local Button guide did not open');
		assert.match(fs.readFileSync(path.join(ext.extensionPath, 'docs', 'designer.ru.md'), 'utf8'), /^## Button\r?$/m);
		log('Offline control help OK');
		await cmd('openDesigner', d);
		await until(isDesigner, 'Could not return from help');
		await cmd('viewCode');
		await until(() => vscode.window.activeTextEditor && path.relative(vscode.window.activeTextEditor.document.uri.fsPath, text.fsPath) === '', 'F7 did not open code');
		await cmd('viewDesigner');
		await until(isDesigner, 'Shift+F7 did not return to the designer');
		await cmd('editTheme', vscode.Uri.file(path.join(app, 'GoFormsSmoke-styles.go')));
		await until(() => current()?.viewType === 'goforms.themeEditor', 'Theme did not open');
		log('Form ↔ code and theme editor OK');
		await vscode.workspace.getConfiguration('goforms').update('language', 'en', vscode.ConfigurationTarget.Workspace);
		assert.equal(vscode.workspace.getConfiguration('goforms').get('language'), 'en');
		await cmd('openDesigner', d);
		await until(isDesigner, 'Lost the custom editor after a language change');
		await cmd('openHelp');
		await until(() => /markdown/i.test(current()?.viewType ?? ''), 'The English manual did not open');
		assert.ok(fs.existsSync(path.join(ext.extensionPath, 'docs', 'designer.md')));
		await cmd('openDesigner', d);
		await until(isDesigner, 'Could not return from the manual');
		await cmd('prepareProject', d);
		await cmd('buildWasm', d);
		for (const file of ['index.html', 'wasm_exec.js', 'GoFormsSmoke.wasm']) {
			assert.ok(fs.statSync(path.join(app, 'build', 'wasm', file)).size > 0, file);
		}
		log('English, module preparation and WebAssembly OK');
		if (process.env.GOFORMS_EDITOR_DESKTOP === 'yes') {
			await cmd('buildDesktop', d);
			const exe = process.platform === 'win32' ? 'GoFormsSmoke.exe' : 'GoFormsSmoke';
			assert.ok(fs.statSync(path.join(app, 'build', 'desktop', exe)).size > 0);
			log('Desktop compilation OK');
		}
		if (process.env.GOFORMS_EDITOR_ANDROID === 'yes') {
			const folder = path.join(app, 'build', 'android');
			// A successful command offers to install the APK. The check stops
			// after packaging and never accepts that optional action.
			let done = false;
			const building = cmd('buildAndroid', d).then(() => { done = true; });
			const apk = () => fs.existsSync(folder) && fs.readdirSync(folder).find(name => name.endsWith('.apk'));
			await until(() => done || apk(), 'Timed out packaging Android', 480000);
			assert.ok(apk(), 'No APK. Check fyne, the NDK and the GoForms build output.');
			const file = path.join(folder, apk());
			const zip = require('yauzl');
			const entries = await new Promise((resolve, reject) => {
				zip.open(file, (err, archive) => {
					if (err) return reject(err);
					const names = [];
					archive.on('entry', item => { if (item.uncompressedSize > 0) names.push(item.fileName); });
					archive.on('error', reject);
					archive.on('end', () => resolve(names));
				});
			});
			assert.ok(entries.includes('AndroidManifest.xml') && entries.includes('classes.dex'));
			assert.ok(entries.some(name => /^lib\/arm64-v8a\/.+\.so$/.test(name)));
			log('Android APK OK · ' + fs.statSync(file).size + ' bytes · arm64-v8a');
			void building;
		}
		log('PASS');
	} catch (error) {
		log(error.stack || String(error));
		throw error;
	}
};
