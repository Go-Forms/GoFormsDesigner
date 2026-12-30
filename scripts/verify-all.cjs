#!/usr/bin/env node
'use strict';
// Run from either checkout via npm --prefix ../GoFormsDesigner run verify:all.
// Use argument vectors (never a shell) for paths with spaces and non-ASCII text.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const manifest = require('../package.json');

const root = path.resolve(__dirname, '..');
const framework = path.resolve(process.env.GOFORMS_DIR || path.join(root, '..', 'GoForms'));
const tool = path.join(root, 'tool');
const file = path.join(root, `${manifest.name}-${manifest.version}.vsix`);
const env = { ...process.env, GOFORMS_DIR: framework, GOWORK: 'off', GOFLAGS: '' };
const headless = { CGO_ENABLED: '0' };
function run(cwd, cmd, args, extra = {}) {
	console.log(`\n[${path.basename(cwd)}] ${path.basename(cmd)} ${args.join(' ')}`);
	execFileSync(cmd, args, { cwd, env: { ...env, ...extra }, stdio: 'inherit', windowsHide: true });
}
const node = (...args) => run(root, process.execPath, args);
const npm = (...args) => node(process.env.npm_execpath, 'run', ...args);
const go = (cwd, args, extra) => run(cwd, 'go', args, { ...headless, ...extra });

async function main() {
	if (!process.env.npm_execpath) throw new Error('Use npm run verify:all');
	const mod = path.join(framework, 'go.mod');
	if (!fs.existsSync(mod) || !/^module\s+github\.com\/Go-Forms\/GoForms\s*$/m.test(fs.readFileSync(mod, 'utf8'))) {
		throw new Error(`Expected GoForms at ${framework}. Set GOFORMS_DIR to the GoForms checkout.`);
	}
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'goforms-check-'));
	try {
		const helper = path.join(tmp, process.platform === 'win32' ? 'designer.exe' : 'designer');
		npm('typecheck');
		npm('check:docs');
		node('--test', '--test-reporter=dot');
		go(tool, ['vet', './...']);
		go(tool, ['test', '-count=1', '-timeout', '6m', './...']);
		go(tool, ['build', '-o', helper, '.'], { GOPROXY: 'off' });
		go(framework, ['test', '-tags', 'ci,doccheck', '-count=1', './...']);
		go(framework, ['build', './...'], { GOARCH: 'wasm', GOOS: 'js' });
		if (fs.existsSync(path.join(framework, 'examples', 'participants'))) {
			go(framework, ['vet', '-tags', 'ci,formbench', './examples/participants']);
		}
		const reference = 'internal/cmd/gendocs/reference.test.cjs';
		if (fs.existsSync(path.join(framework, reference))) run(framework, process.execPath, ['--test', reference]);
		if (fs.existsSync(path.join(framework, 'cmd', 'goforms'))) {
			go(framework, ['test', '-tags', 'ci,designer', '-count=1', '-run', '^TestDesignerRoundTrip$', './cmd/goforms'],
				{ GOFORMS_DESIGNER: helper });
		}
		node('scripts/check-templates.cjs', ...(process.argv.includes('--desktop') ? ['--desktop'] : []));
		npm('package', '--', '--out', file);
		node('scripts/check-package.cjs', file);
		console.log(`\nOK · ${file}`);
	} finally {
		await fs.promises.rm(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
	}
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
