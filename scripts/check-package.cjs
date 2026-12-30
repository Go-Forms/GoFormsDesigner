#!/usr/bin/env node
'use strict';
// Verify the archive users install, including dotfiles, not just the source tree.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const yauzl = require('yauzl');
const root = path.resolve(__dirname, '..');
const manifest = require('../package.json');
const file = path.resolve(process.argv[2] || `${manifest.name}-${manifest.version}.vsix`);

function readZip(file) {
	return new Promise((resolve, reject) => {
		yauzl.open(file, { lazyEntries: true }, (error, zip) => {
			if (error) return reject(error);
			const entries = new Map();
			zip.on('error', reject);
			zip.on('end', () => resolve(entries));
			zip.on('entry', entry => {
				const name = entry.fileName;
				if (name.endsWith('/')) return zip.readEntry();
				if (entries.has(name)) return reject(new Error('Duplicate file in package: ' + name));
				zip.openReadStream(entry, (err, stream) => {
					if (err) return reject(err);
					const parts = [];
					stream.on('error', reject);
					stream.on('data', part => parts.push(part));
					stream.on('end', () => { entries.set(name, Buffer.concat(parts)); zip.readEntry(); });
				});
			});
			zip.readEntry();
		});
	});
}

function* runtime(dir) {
	for (const item of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
		const rel = dir + '/' + item.name;
		if (item.isDirectory()) yield* runtime(rel);
		else if (dir !== 'tool' || (/\.(go|mod)$/.test(rel) && !rel.endsWith('_test.go'))) yield rel;
	}
}

async function main() {
	const zip = await readZip(file);
	const content = rel => {
		const data = zip.get('extension/' + rel);
		assert.ok(data, 'Missing from VSIX: ' + rel);
		return data;
	};
	const info = JSON.parse(content('package.json'));
	for (const k of ['name', 'publisher', 'version', 'main']) assert.equal(info[k], manifest[k], k);
	assert.equal(info.publisher + '.' + info.name, 'goforms.goforms-designer');
	assert.ok(zip.has('extension.vsixmanifest'));
	for (const name of zip.keys()) {
		assert.doesNotMatch(name, /^extension\/(?:\.git\/|node_modules\/|src\/|test(?:lib)?\/|scripts\/)|(?:_test\.go|\.(?:exe|vsix|map))$/i);
	}
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'goforms-vsix-'));
	try {
		const files = ['package.nls.json', 'package.nls.ru.json', 'dist/extension.js'];
		for (const dir of ['media', 'templates', 'tool', 'snippets', 'docs']) files.push(...runtime(dir));
		files.push(...[...runtime('images')].filter(item => item.endsWith('.jpg')));
		for (const rel of files) {
			const bytes = content(rel);
			assert.ok(bytes.equals(fs.readFileSync(path.join(root, rel))), 'Stale package file: ' + rel);
			if (rel.startsWith('tool/')) fs.writeFileSync(path.join(tmp, path.basename(rel)), bytes);
		}
		const run = { cwd: tmp, windowsHide: true, env: { ...process.env, GOPROXY: 'off', GOWORK: 'off', GOFLAGS: '', CGO_ENABLED: '0' } };
		const bin = path.join(tmp, process.platform === 'win32' ? 'helper.exe' : 'helper');
		execFileSync('go', ['build', '-o', bin, '.'], run);
		const catalog = JSON.parse(execFileSync(bin, ['catalog'], run));
		assert.ok(Object.keys(catalog).length >= 30, 'Embedded catalog is incomplete');
		for (const lang of ['designer.md', 'designer.ru.md']) {
			const manual = content('docs/' + lang).toString('utf8').replace(/\r/g, '');
			assert.ok(manual.includes('\n## API\n'), 'Reference missing from ' + lang);
			for (const type of Object.keys(catalog)) {
				assert.ok(manual.includes('\n## ' + type + '\n'), lang + ' has no ' + type + ' section');
			}
		}
		console.log(`${info.publisher}.${info.name} ${info.version} · ${zip.size} files · packaged helper OK`);
		console.log('SHA256 ' + crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
	} finally {
		await fs.promises.rm(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
	}
}
main().catch(error => { console.error(error); process.exitCode = 1; });
