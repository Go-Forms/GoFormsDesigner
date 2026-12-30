'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const root = path.resolve(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8').replace(/\r/g, '');
const slug = title => title.toLowerCase().replace(/[^\p{L}\d_ -]/gu, '').replace(/ /g, '-');
const links = text => Array.from(text.matchAll(/\]\(([^)]+)\)/g), match => match[1]);
const headings = file => [...source(file).matchAll(/^#{1,6}\s+(.+)$/gm)].map(m => slug(m[1]));
const manuals = ['docs/designer.ru.md', 'docs/designer.md'];

test('the offline guide and reference share the same control anchors in both languages', () => {
	const sections = manuals.map(file => {
		const text = source(file);
		assert.equal(text.split('\n## API\n').length, 2, file);
		const reference = text.split('\n## API\n')[1];
		const titles = headings(file);
		const types = [...reference.matchAll(/^## (\w+)$/gm)].map(m => m[1]);
		assert.ok(types.length >= 44);
		for (const type of types) {
			assert.ok(text.includes('[' + type + '](#' + type.toLowerCase() + ')'));
			assert.equal(titles.filter(h => h === type.toLowerCase()).length, 1, type);
		}
		return types;
	});
	assert.deepEqual(sections[0], sections[1]);
});

test('manual links, images and Marketplace links into this repository resolve', () => {
	const project = /^(?:https:\/\/raw\.githubusercontent\.com\/Go-Forms\/GoFormsDesigner\/main\/|https:\/\/github\.com\/Go-Forms\/GoFormsDesigner\/blob\/main\/)/;
	const cache = new Map();
	for (const file of ['README.md', ...manuals]) {
		let checked = 0;
		for (const raw of links(source(file))) {
			const target = decodeURIComponent(raw.replace(project, ''));
			if (/^https:\/\//.test(target)) continue;
			const [name, hash] = target.split('#');
			const dest = name ? path.posix.normalize(path.posix.join(path.posix.dirname(file), name)) : file;
			assert.ok(!dest.startsWith('..') && fs.existsSync(path.join(root, dest)), file + ' → ' + dest);
			if (hash) {
				if (!cache.has(dest)) cache.set(dest, new Set(headings(dest)));
				assert.ok(cache.get(dest).has(hash), file + ' → ' + raw);
			}
			checked++;
		}
		assert.ok(checked >= (file === 'README.md' ? 5 : 100), file);
	}
});

test('the first program agrees with the empty project and the in-editor walkthrough', () => {
	const main = source('templates/empty/Forms/MainForm/MainForm-designer.go');
	assert.match(main, /func \(mf \*MainForm\) initializeComponent/);
	for (const index of [0, 1]) {
		const line = 'mf.textBox1.SetText("' + (index ? 'Hello!' : 'Привет!') + '")';
		for (const file of ['README.md', 'docs/walkthrough/code-behind.md', manuals[index],
			index ? 'templates/empty/README.md' : 'templates/empty/README.ru.md']) {
			assert.ok(source(file).includes(line), file + ' should teach ' + line);
		}
	}
});
