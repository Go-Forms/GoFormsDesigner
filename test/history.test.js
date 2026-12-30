const assert = require('node:assert');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');

function load(entry) {
	const built = esbuild.buildSync({
		entryPoints: [path.join(root, 'src', entry)],
		bundle: true,
		write: false,
		format: 'cjs',
		platform: 'node',
		target: 'node18',
		alias: { vscode: path.join(root, 'testlib', 'vscodeShim.js') },
	});
	const filename = path.join(root, 'src', entry.replace(/\.ts$/, '.bundle.js'));
	const mod = new Module(filename);
	mod.filename = filename;
	mod.paths = Module._nodeModulePaths(path.dirname(filename));
	mod._compile(built.outputFiles[0].text, filename);
	return mod.exports;
}

const { FormHistory } = load('history.ts');

function form(t, dirty) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gf-history-'));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	const designer = path.join(dir, 'MainForm-designer.go');
	const code = path.join(dir, 'MainForm.go');
	const helper = path.join(dir, 'helpers.go');
	fs.writeFileSync(designer, 'x=10');
	fs.writeFileSync(helper, 'first');
	return { history: new FormHistory(dirty), code, helper, designer };
}

const read = p => fs.readFileSync(p, 'utf8');
const move = (file, before = 'x=10', after = 'x=11') => ({ file, before, after });

test('undo of a one pixel move preserves later edits to code and to helpers', t => {
	const { history, designer, code, helper } = form(t);
	fs.writeFileSync(code, 'first');
	history.commit([move(designer)]);
	fs.writeFileSync(code, 'manual edit');
	fs.writeFileSync(helper, 'another manual edit');
	history.step(true);
	assert.equal(read(designer), 'x=10');
	history.step(false);
	assert.equal(read(designer), 'x=11');
	assert.equal(read(code), 'manual edit');
	assert.equal(read(helper), 'another manual edit');
});

test('one step restores both halves of a rename', t => {
	const { history, designer, code } = form(t);
	fs.writeFileSync(code, 'form.save');
	history.commit([move(designer), move(code, 'form.save', 'form.submit')]);
	history.step(true);
	assert.deepEqual([read(designer), read(code)], ['x=10', 'form.save']);
	history.step(false);
	assert.deepEqual([read(designer), read(code)], ['x=11', 'form.submit']);
});

test('undo and redo of a new method remove and restore only the original stub', t => {
	const { history, designer, code } = form(t);
	history.commit([move(designer), move(code, null, 'stub')]);
	history.step(true);
	assert.ok(!fs.existsSync(code));
	history.step(false);
	assert.equal(read(code), 'stub');
	fs.writeFileSync(code, 'real code');
	assert.throws(() => history.step(true), /MainForm\.go/);
	assert.deepEqual([read(designer), read(code)], ['x=11', 'real code']);
	assert.deepEqual(history.state, { canUndo: true, canRedo: false });
});

test('dirty buffers prevent partial commits and do not consume history', t => {
	let dirty;
	const { history, designer, code } = form(t, name => name === dirty);
	dirty = code;
	assert.throws(() => history.commit([move(designer), move(code, null, 'stub')]), /MainForm\.go/);
	assert.equal(history.state.canUndo, false);
	history.commit([move(designer)]);
	dirty = designer;
	assert.throws(() => history.step(true), /MainForm-designer/);
	assert.equal(read(designer), 'x=11');
	dirty = undefined;
	history.step(true);
	assert.equal(read(designer), 'x=10');
});

test('a stale plan cannot overwrite an external save, including during redo', t => {
	const { history, designer } = form(t);
	history.commit([move(designer)]);
	history.step(true);
	fs.writeFileSync(designer, 'external');
	assert.throws(() => history.commit([move(designer)]));
	assert.throws(() => history.step(false));
	assert.equal(read(designer), 'external');
	assert.equal(history.state.canRedo, true);
});

test('holding an arrow makes one undo step, a new change invalidates redo', t => {
	const { history, designer } = form(t);
	for (let x = 10; x < 42; x++) history.commit([move(designer, 'x=' + x, 'x=' + (x+1))], 'key-1');
	assert.equal(read(designer), 'x=42');
	history.step(true);
	assert.equal(read(designer), 'x=10');
	assert.equal(history.state.canUndo, false);
	history.commit([move(designer)]);
	assert.equal(history.state.canRedo, false);
});
