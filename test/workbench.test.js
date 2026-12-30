'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { install } = require('../testlib/domShim');
const button = (id, x = 36, y = 18) => ({
	id, x, y, w: 90, h: 30, parent: '', type: 'Button', text: 'Нажать', supported: true, props: {}, events: {},
});
const model = controls => ({
	receiverType: 'MainForm', recvVar: 'mf', formTitle: 'Редактор', formWidth: 700, formHeight: 450, controls,
	formProps: { centerOnScreen: 'true' },
});
const common = {
	Category: 'Common Controls', DefaultW: 90, DefaultH: 30, Setters: { SetText: 'text', SetEnabled: 'enabled' },
	Events: ['Click', 'DoubleClick', 'MouseMove'], Kinds: { enabled: 'bool' },
};
const catalog = {
	Form: { Type: 'Form', Events: ['Load'], Calls: { centerOnScreen: 'CenterOnScreen' } },
	Button: { ...common, Type: 'Button' },
	TextBox: { ...common, Type: 'TextBox', DefaultW: 160 },
	Panel: { ...common, Type: 'Panel', IsContainer: true, DefaultW: 250, DefaultH: 150 },
	Timer: { ...common, Type: 'Timer', NonVisual: true, Events: ['Tick'], Setters: { SetEnabled: 'enabled' } },
};
function open(controls = [], lang = 'ru') {
	const dom = install(lang);
	for (const file of ['gridLayout', 'renderPlan', 'dockLayout', 'panelLayout', 'geometry', 'designer']) {
		const path = require.resolve('../media/' + file);
		delete require.cache[path];
		require(path);
	}
	dom.send({ type: 'init', model: model(controls), catalog, categories: ['Common Controls'] });
	dom.changes = () => dom.posted.filter(m => m.type === 'apply');
	dom.pick = id => {
		const box = dom.el('object-select');
		box.value = id;
		box.dispatch('change');
	};
	dom.tool = name => dom.el('controls-panel').querySelectorAll('.toolbox-item').find(el => el.dataset.type === name);
	dom.prop = name => dom.el('properties-panel').querySelector('.prop-row[data-prop="' + name + '"]');
	dom.ctrl = id => dom.el('form-canvas').querySelector('.ctrl[data-id="' + id + '"]');
	return dom;
}

test('the 24-key contest regression retains all 192 pixels through delayed and coalesced replies', () => {
	const dom = open([button('a')]);
	dom.pick('a');
	const field = dom.prop('Name').querySelector('input');
	const arrow = () => dom.keydown({ key: 'ArrowRight', ctrlKey: true });
	for (let i = 0; i < 24; i++) arrow();
	const changes = dom.changes();
	assert.equal(changes.length, 24);
	assert.ok(changes.every(m => m.group && m.group === changes[0].group));
	assert.equal(changes.at(-1).ops[0].x, 228);
	assert.equal(dom.ctrl('a').style.left, '228px');
	dom.send({ type: 'model', request: changes[0].request, model: model([button('a', 44)]) });
	assert.equal(dom.ctrl('a').style.left, '228px');
	assert.equal(dom.prop('X').querySelector('input').value, '228');
	assert.equal(field, dom.prop('Name').querySelector('input'), 'moving must not rebuild the inspector');
	dom.send({ type: 'model', request: changes.at(-1).request, model: model([button('a', 228)]), canUndo: true });
	assert.equal(dom.el('undo').disabled, false);
	dom.el('undo').click();
	assert.deepEqual(dom.posted.at(-1), { type: 'undo' });
	dom.send({ type: 'model', model: model([button('a', 36)]), canUndo: false, canRedo: true });
	assert.equal(dom.ctrl('a').style.left, '36px');
	assert.equal(dom.el('redo').disabled, false);
});

test('failed edits restore the confirmed position and keep the selected control', () => {
	const dom = open([button('a')]);
	dom.pick('a');
	dom.keydown({ key: 'ArrowRight' });
	dom.send({ type: 'error', request: dom.changes()[0].request, message: 'Conflict' });
	assert.equal(dom.ctrl('a').style.left, '36px');
	assert.equal(dom.el('object-select').value, 'a');
	assert.match(dom.el('toast-stack').textContent, /Conflict/);
});

test('Russian physical keys work on the canvas and editing shortcuts stay native inside inputs', () => {
	const dom = open([button('ok')]);
	dom.pick('ok');
	const field = dom.prop('Name').querySelector('input');
	let intercepted = 0;
	for (const [key, code] of [['я', 'KeyZ'], ['н', 'KeyY'], ['в', 'KeyD'], ['ф', 'KeyA']]) {
		dom.keydown({ key, code, ctrlKey: true, target: field, preventDefault() { intercepted++; } });
	}
	assert.equal(intercepted, 0);
	dom.keydown({ key: 'я', code: 'KeyZ', ctrlKey: true, target: dom.document.body });
	assert.equal(dom.posted.at(-1).type, 'undo');
	dom.keydown({ key: 'F2' });
	assert.equal(dom.document.activeElement, field);
});

test('invalid names are restored immediately and a valid rename is sent once', () => {
	const dom = open([button('one'), button('two')]);
	dom.pick('one');
	const input = dom.prop('Name').querySelector('input');
	for (const name of ['', 'two', '1text', 'var', '_', 'ab cd', 'a.b']) {
		input.value = name;
		input.dispatch('change');
		assert.equal(input.value, 'one');
	}
	assert.equal(dom.changes().length, 0);
	input.value = 'newName';
	input.dispatch('change');
	assert.deepEqual(dom.changes()[0].ops, [{ op: 'rename', id: 'one', value: 'newName' }]);
	dom.send({ type: 'error', message: 'Edited by another process', request: dom.changes()[0].request });
	assert.equal(dom.el('object-select').value, 'one');
});

test('filter stays focused, understands both languages and Enter inserts the first match', () => {
	const dom = open();
	const search = dom.el('toolbox-search');
	search.focus();
	for (const term of ['поле', 'text box', 'ТЕКСТОВОЕ', 'TextBox']) {
		search.value = term;
		search.dispatch('input');
		assert.equal(dom.document.activeElement, dom.el('toolbox-search'));
		assert.deepEqual(dom.el('controls-panel').querySelectorAll('.toolbox-item').map(el => el.dataset.type), ['TextBox']);
	}
	search.dispatch('keydown', { key: 'Enter' });
	assert.equal(dom.changes()[0].ops[0].type, 'TextBox');
	assert.equal(dom.el('object-select').value, 'textBox1');
});

test('quick inserts allocate distinct names and do not overlap before the host responds', () => {
	const dom = open();
	for (const name of ['TextBox', 'Button', 'Button', 'Button']) dom.tool(name).click();
	const changes = dom.changes().map(m => m.ops[0]);
	assert.deepEqual(changes.map(m => m.id), ['textBox1', 'button1', 'button2', 'button3']);
	for (const [i, a] of changes.entries()) {
		for (const b of changes.slice(i + 1)) assert.ok(a.y + a.h <= b.y || a.x + a.w <= b.x);
	}
	dom.send({ type: 'model', request: 1, model: model([{ ...changes[0], supported: true }]) });
	assert.equal(dom.el('object-select').value, 'button3');
});

test('a pointer drop onto a nested panel respects zoom and emits a single parent-relative edit', () => {
	const dom = open([{ ...button('p'), type: 'Panel', w: 250, h: 150 }]);
	const zoom = dom.el('zoom-select');
	zoom.value = '2';
	zoom.dispatch('change');
	const pane = dom.ctrl('p');
	pane.getBoundingClientRect = () => ({ left: 100, top: 100, width: 500, height: 300 });
	dom.document.elementsFromPoint = () => [pane, dom.el('form-canvas')];
	const b = dom.tool('Button');
	b.dispatch('pointerdown', { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
	b.dispatch('pointermove', { clientX: 200, clientY: 150 });
	assert.ok(pane.classList.contains('drop-host'));
	b.dispatch('pointerup', { clientX: 200, clientY: 150 });
	b.dispatch('click', { detail: 1 });
	assert.equal(dom.changes().length, 1);
	const { parent, x, y } = dom.changes()[0].ops[0];
	assert.deepEqual({ parent, x, y }, { parent: 'p', x: 50, y: 25 });
	assert.equal(dom.document.querySelector('.tool-ghost'), null);
});

test('Escape cancels a palette drag without inserting a control', () => {
	const dom = open();
	const b = dom.tool('Button');
	b.dispatch('pointerdown', { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
	b.dispatch('pointermove', { clientX: 100, clientY: 50 });
	dom.keydown({ key: 'Escape' });
	b.dispatch('pointerup', { clientX: 100, clientY: 50 });
	b.dispatch('click', { detail: 1 });
	assert.equal(dom.changes().length, 0);
	assert.equal(dom.document.querySelector('.tool-ghost'), null);
});

test('Timer starts unchecked and centerOnScreen is a real checkbox', () => {
	const dom = open([{ id: 'clock', type: 'Timer', supported: true, props: {} }]);
	const center = dom.prop('centerOnScreen').querySelector('input');
	assert.equal(center.type, 'checkbox');
	assert.equal(center.checked, true);
	dom.pick('clock');
	const enabled = dom.prop('enabled').querySelector('input');
	assert.equal(enabled.type, 'checkbox');
	assert.equal(enabled.checked, false);
	enabled.checked = true;
	enabled.dispatch('change');
	assert.deepEqual(dom.changes().at(-1).ops, [{ op: 'setProp', id: 'clock', prop: 'enabled', value: 'true' }]);
});

test('the event pane searches in Russian, Enter opens the code and preserves existing names', () => {
	const dom = open([{ ...button('ok'), events: { Click: 'ok_Click' } }]);
	dom.pick('ok');
	dom.el('mode-events').click();
	const area = dom.el('properties-panel');
	const event = area.querySelector('.event-row[data-prop="event.Click"]');
	assert.equal(event.parentElement.hidden, false);
	assert.equal(dom.prop('Name').parentElement.hidden, true);
	const filter = dom.el('property-search');
	filter.value = 'движется';
	filter.dispatch('input');
	assert.equal(event.hidden, true);
	assert.equal(area.querySelector('.event-row[data-prop="event.MouseMove"]').hidden, false);
	filter.value = 'Click';
	filter.dispatch('input');
	const field = event.querySelector('input');
	assert.equal(field.value, 'ok_Click');
	field.dispatch('keydown', { key: 'Enter' });
	assert.equal(dom.posted.at(-1).type, 'gotoHandler');
	field.value = 'other_Click';
	field.dispatch('keydown', { key: 'Enter' });
	assert.equal(dom.posted.at(-1).handler, 'other_Click');
	assert.equal(dom.posted.at(-1).reveal, true);
});

test('changing the UI language keeps source, selection and event mode intact', () => {
	const dom = open([button('ok')]);
	dom.pick('ok');
	dom.el('mode-events').click();
	assert.match(dom.el('mode-events').textContent, /События/);
	dom.el('switch-language').click();
	assert.deepEqual(dom.posted.at(-1), { type: 'language', language: 'en' });
	dom.send(dom.posted.at(-1));
	assert.equal(dom.el('object-select').value, 'ok');
	assert.equal(dom.el('mode-events').textContent, 'Events');
	assert.equal(dom.el('mode-events').getAttribute('aria-pressed'), 'true');
	assert.equal(dom.prop('text').querySelector('input').value, 'Нажать');
	assert.equal(dom.changes().length, 0);
});

test('canvas focus mode restores both panes and keeps previously hidden panes hidden', () => {
	const dom = open();
	dom.el('toggle-tools').click();
	dom.keydown({ key: '0', altKey: true });
	assert.equal(dom.el('toolbox').hidden, true);
	assert.equal(dom.el('side-panel').hidden, true);
	dom.el('focus-mode').click();
	assert.equal(dom.el('toolbox').hidden, true);
	assert.equal(dom.el('side-panel').hidden, false);
});

test('parse errors link to their source line and a valid save restores the UI', () => {
	const dom = open();
	dom.send({ type: 'parseError', message: 'MainForm-designer.go:19:2: expected operand' });
	assert.equal(dom.el('form-canvas'), null);
	dom.el('open-error').click();
	assert.deepEqual(dom.posted.at(-1), { type: 'openSource', line: 19 });
	dom.send({ type: 'init', model: model([button('a')]), catalog: { ...catalog } });
	assert.ok(dom.ctrl('a'));
	assert.ok(dom.tool('Button'));
});

test('the toolbox can place a large control in a tiny host and reports a full form', () => {
	open();
	const { place } = globalThis.GoFormsToolbox;
	assert.deepEqual(place({ w: 70, h: 20 }, { w: 80, h: 45 }, []), { x: 0, y: 0, w: 70, h: 20 });
	assert.equal(place({ w: 50, h: 50 }, { w: 10, h: 10 }, [{ x: 0, y: 0, w: 50, h: 50 }]), null);
	assert.deepEqual(place({ w: 50, h: 50 }, { w: 20, h: 20 }, [], { x: -1, y: 48 }), { x: 0, y: 30, w: 20, h: 20 });
});

test('the first form offers an optional one-step drag-free starting layout with a single Undo', () => {
	const dom = open();
	assert.equal(dom.el('first-steps').hidden, false);
	dom.el('insert-pair').click();
	const { request, ops } = dom.changes()[0];
	assert.deepEqual(ops.map(o => o.id), ['textBox1', 'button1']);
	assert.equal(ops[0].text, '');
	assert.equal(ops[1].text, 'Нажать');
	assert.equal(dom.el('first-steps').hidden, true);
	assert.equal(dom.el('object-select').value, 'button1');
	assert.equal(dom.changes().length, 1);
	assert.ok(ops[0].x + ops[0].w <= ops[1].x);
	dom.send({ type: 'model', request, model: model(ops.map(c => ({ ...c, supported: true }))), canUndo: true });
	dom.el('undo').click();
	dom.send({ type: 'model', model: model([]), canUndo: false, canRedo: true });
	assert.equal(dom.el('first-steps').hidden, false);
	dom.el('hide-steps').click();
	dom.send({ type: 'language', language: 'en' });
	assert.equal(dom.el('first-steps').hidden, true);
});

test('the starting layout fits a small form and the guide uses its actual receiver', () => {
	const dom = open([], 'en');
	dom.send({ type: 'model', model: { ...model([]), recvVar: 'dlg', formWidth: 100, formHeight: 80 } });
	dom.el('first-help').click();
	const guide = dom.document.querySelector('.gf-guide');
	assert.equal(guide.open, true);
	assert.equal(guide.querySelector('pre').textContent, 'dlg.textBox1.SetText("Hello!")');
	dom.el('guide-designer').click();
	assert.equal(guide.open, false);
	assert.deepEqual(dom.posted.at(-1), { type: 'documentation', topic: 'designer' });
	dom.el('insert-pair').click();
	const [field, btn] = dom.changes()[0].ops;
	assert.ok(field.y + field.h <= btn.y && btn.y + btn.h <= 80);
	assert.ok(field.x + field.w <= 100 && btn.x + btn.w <= 100);
	assert.equal(btn.text, 'Click me');
});

test('property help opens the selected type and defaults to the form', () => {
	const dom = open([button('ok')]);
	dom.el('control-help').click();
	assert.deepEqual(dom.posted.at(-1), { type: 'documentation', topic: 'Form' });
	dom.pick('ok');
	dom.keydown({ key: 'F1', altKey: true });
	assert.deepEqual(dom.posted.at(-1), { type: 'documentation', topic: 'Button' });
	assert.equal(dom.changes().length, 0);
});

test('pinning a toolbox control synchronizes other open forms and survives switching languages', () => {
	const dom = open();
	const firstGroup = () => dom.el('controls-panel').querySelector('.toolbox-group');
	dom.tool('TextBox').parentElement.querySelector('.star').click();
	assert.deepEqual(dom.posted.at(-1), { type: 'favorite', control: 'TextBox', pinned: true });
	assert.match(firstGroup().textContent, /Избранное/);
	dom.send({ type: 'language', language: 'en' });
	assert.match(firstGroup().textContent, /Favorites/);
	dom.send({ type: 'favorites', favorites: ['Button', 'Panel'] });
	assert.equal(dom.tool('Button').parentElement.querySelector('.star').getAttribute('aria-pressed'), 'true');
	assert.equal(dom.tool('TextBox').parentElement.querySelector('.star').getAttribute('aria-pressed'), 'false');
	dom.send({ type: 'favorites', favorites: [] });
	assert.doesNotMatch(firstGroup().textContent, /Favorites/);
	assert.equal(dom.posted.filter(m => m.type === 'favorite').length, 1);
});
