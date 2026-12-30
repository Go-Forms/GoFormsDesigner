'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { publisher, name, version } = require('../package.json');
const changes = fs.readFileSync(path.resolve(__dirname, '../CHANGELOG.md'), 'utf8').replace(/\r/g, '');
const header = '\n## ' + version + '\n';
const start = changes.indexOf(header);
if (start < 0) throw new Error('Missing changelog entry for ' + version);
const entry = changes.slice(start + header.length).split('\n## ')[0].trim();
if (!entry) throw new Error('Empty changelog entry for ' + version);
const docs = 'https://github.com/Go-Forms/GoFormsDesigner/blob/v' + version + '/docs/designer';
console.log('[VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=' + publisher + '.' + name + ') · ' +
	'[Руководство и справочник](' + docs + '.ru.md) · [User guide and reference](' + docs + '.md)');
console.log('\n' + entry);
