'use strict';
// Render the default tab stops of every contributed Go snippet, then build
// them together with the same module graph a new application receives.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const snippets = require('../snippets/goforms.json');

function defaults(body) {
	const stops = new Map();
	const source = [body].flat().join('\n');
	const result = source.replace(/\$\{(\d+)(?::([^}]+)|\|([^}]+)\|)\}|\$(\d+)/g,
		(_, index, fallback, options, bare) => {
			const key = index || bare;
			if (index) {
				const value = options ? options.split(',')[0] : fallback;
				if (stops.has(key)) assert.equal(stops.get(key), value, 'inconsistent mirrors for $' + key);
				stops.set(key, value);
			}
			return stops.get(key) || '';
		});
	assert.doesNotMatch(result, /\$\{|\$\d/);
	return result;
}

function checkSnippets(root) {
	const files = Object.fromEntries(Object.values(snippets).filter(s => s.prefix).map(s => [s.prefix, defaults(s.body)]));
	const dir = path.join(root, 'snippetcheck');
	const write = (file, contents) => {
		const name = path.join(dir, file);
		fs.mkdirSync(path.dirname(name), {recursive: true});
		fs.writeFileSync(name, contents + '\n');
	};
	const mod = fs.readFileSync(path.join(root, 'go.mod'), 'utf8').match(/^module\s+(\S+)/m)[1];
	write('main.go', files.gfmain.replace('myapp/Forms/', mod + '/snippetcheck/Forms/'));
	write('Forms/MainForm/MainForm-designer.go', files.gfform.replace('*goforms.Form', `*goforms.Form
	btnOK, btnCancel, button1 *goforms.Button
	lblName, lblOnTab, lblError *goforms.Label
	txtName, txtNotes, txtPass, textBox1 *goforms.TextBox
	chkAgree, chkOne *goforms.CheckBox
	rbSmall, rbLarge *goforms.RadioButton
	sizeGroup *goforms.RadioButtonGroup
	cboCountry *goforms.ComboBox
	lstItems *goforms.ListBox
	grid *goforms.DataGridView
	bindingSource1 *goforms.BindingSource
	tree *goforms.TreeView
	grpChoices *goforms.GroupBox
	panel *goforms.Panel
	tabs *goforms.TabControl
	toolStrip *goforms.ToolStrip
	statusStrip *goforms.StatusStrip
	statusText *goforms.StatusStripPanel
	timer *goforms.Timer`));
	const code = [`package mainform
import goforms "github.com/Go-Forms/GoForms"

type factory struct{}
func (factory) NewSettingsForm() *goforms.Form { return goforms.NewForm("Settings", 300, 200) }
func (factory) NewAboutForm() *goforms.Form { return goforms.NewForm("About", 300, 200) }
var settingsform, aboutform factory
var rows [][]string
var unsaved bool

func (mf *MainForm) chkAgree_CheckedChanged(any, goforms.EventArgs) {}
func (mf *MainForm) cboCountry_SelectedIndexChanged(any, goforms.EventArgs) {}
func (mf *MainForm) lstItems_SelectedIndexChanged(any, goforms.EventArgs) {}
func (mf *MainForm) grid_SelectionChanged(any, goforms.GridCellEventArgs) {}
func (mf *MainForm) mnuOpen_Click(any, goforms.EventArgs) {}
func (mf *MainForm) toolNew_Click() {}
`];
	for (const [prefix, text] of Object.entries(files)) {
		if (prefix === 'gfform' || prefix === 'gfmain') continue;
		code.push('// ' + prefix);
		if (['gfhandler', 'gfload', 'gftheme'].includes(prefix)) code.push(text);
		else code.push('func (mf *MainForm) ' + prefix + '() {', text, '}');
	}
	write('Forms/MainForm/MainForm.go', code.join('\n'));
	execFileSync('go', ['build', '-mod=readonly', './snippetcheck/...'], {
		cwd: root, windowsHide: true, stdio: 'inherit',
		env: { ...process.env, GOOS: 'js', GOARCH: 'wasm', CGO_ENABLED: '0', GOWORK: 'off', GOFLAGS: '' }
	});
	console.log('Snippets OK · ' + Object.keys(files).length);
}

module.exports = { checkSnippets };
