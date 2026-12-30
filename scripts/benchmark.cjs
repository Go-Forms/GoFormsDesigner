// Benchmark the same read-only action through the CLI and the session protocol.
// Includes helper transport and parsing. Does not include disk writes or webview rendering.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goforms-bench-'));
const count = Math.max(10, Math.min(500, Math.trunc(Number(process.argv[2]) || 50)));
const binary = path.join(dir, process.platform === 'win32' ? 'designer.exe' : 'designer');
const file = path.join(dir, 'MainForm-designer.go');

async function measure(operation) {
	const times = [];
	for (let i = 0; i < count + 3; i++) {
		const start = performance.now();
		const result = await operation();
		const elapsed = performance.now() - start;
		assert.equal(result.model.controls.find(c => c.id === 'btnGreet').x, 51);
		if (i >= 3) times.push(elapsed);
	}
	times.sort((a, b) => a - b);
	const median = (times[Math.floor((count - 1) / 2)] + times[Math.floor(count / 2)]) / 2;
	return { median: +median.toFixed(2), p95: +times[Math.ceil(count * .95) - 1].toFixed(2) };
}

async function run() {
	const source = fs.readFileSync(path.join(root, 'templates/example/Forms/MainForm/MainForm-designer.go'), 'utf8');
	fs.writeFileSync(file, source.replaceAll('{{MODULE}}', 'Demo').replaceAll('{{APP_NAME}}', 'Demo'));
	fs.writeFileSync(path.join(dir, 'go.mod'), 'module Demo\n\ngo 1.23.0\n');
	const script = path.join(dir, 'session.cjs');
	esbuild.buildSync({
		entryPoints: [path.join(root, 'src/layoutSession.ts')], bundle: true, outfile: script, platform: 'node',
		alias: { vscode: path.join(root, 'testlib/vscodeShim.js') },
	});
	const { LayoutSession } = require(script);
	execFileSync('go', ['build', '-o', binary, '.'], {
		cwd: path.join(root, 'tool'), windowsHide: true, env: { ...process.env, GOWORK: 'off', GOPROXY: 'off' },
	});
	const actions = [{ op: 'setBounds', id: 'btnGreet', x: 51, y: 80, w: 90, h: 30 }];
	const input = JSON.stringify({ ops: actions });
	const session = new LayoutSession({ ensureBinary: async () => binary }, file);
	try {
		const open = await session.open();
		assert.ok(open.catalog.Button && open.catalog.Timer);
		await assert.rejects(session.plan([{ op: 'remove', id: 'unknownControl' }]));
		const cold = await measure(() => JSON.parse(execFileSync(binary, ['plan', file], { input, windowsHide: true })));
		const warm = await measure(() => session.plan(actions));
		assert.equal(fs.readFileSync(file, 'utf8'), open.source);
		console.log(JSON.stringify({ platform: process.platform, arch: process.arch, edits: count, controls: open.model.controls.length,
			units: 'ms per plan', newProcess: cold, session: warm }, null, 2));
	} finally { session.dispose(); }
}

run().catch(err => { console.error(err); process.exitCode = 1; })
	.finally(() => fs.promises.rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
