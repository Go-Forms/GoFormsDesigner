// A toolbox click finds a free rectangle. A drop uses the exact pointed location.
(function () {
	'use strict';
	const { el, button, icon, tr, t, names } = globalThis.GoFormsUI;

	function place(box, size, siblings, point) {
		const width = box.w || size.w;
		const height = box.h || size.h;
		const w = Math.max(1, Math.min(size.w, width));
		const h = Math.max(1, Math.min(size.h, height));
		const clamp = (n, limit) => Math.round(Math.max(0, Math.min(n, limit)));
		if (point) return { x: clamp(point.x, width - w), y: clamp(point.y, height - h), w, h };
		const pad = box.padding || {};
		const x0 = clamp(Math.max(pad.left || 0, 16), width - w);
		const y0 = clamp(Math.max(pad.top || 0, 16), height - h);
		if (!siblings.length) return { x: x0, y: y0, w, h };
		// Prefer a column of controls, like a typical single-page input form.
		// Only try candidates at rectangle edges. No per-pixel search on large forms.
		for (const gap of [8, 0]) {
			const xs = new Set([x0]), ys = new Set([y0]);
			if (!gap) { xs.add(0); ys.add(0); }
			for (const c of siblings) {
				if (c.x + c.w + gap + w <= width) xs.add(Math.max(0, c.x + c.w + gap));
				if (c.y + c.h + gap + h <= height) ys.add(Math.max(0, c.y + c.h + gap));
			}
			const asc = (a, b) => a - b;
			const rows = Array.from(ys).sort(asc);
			for (const x of Array.from(xs).sort(asc)) {
				const neighbors = siblings.filter(c => c.x < x + w + gap && x < c.x + c.w + gap);
				for (const y of rows) {
					if (!neighbors.some(c => c.y < y + h + gap && y < c.y + c.h + gap)) return { x, y, w, h };
				}
			}
		}
		return null;
	}

	function create(vscode, actions) {
		const saved = () => vscode.getState?.() || {};
		const stars = new Set(saved().favorites || []);
		const folded = new Set(saved().foldedTools || []);
		const remember = () => vscode.setState?.({ ...saved(), favorites: [...stars], foldedTools: [...folded] });
		const host = document.getElementById('controls-panel');
		let lastCatalog, lastTerm, drag;
		const normalize = value => value.toLocaleLowerCase().replace(/ё/g, 'е').replace(/[\s_-]/g, '');

		function draw(catalog, categories, term, force) {
			if (!catalog || (!force && catalog === lastCatalog && term === lastTerm)) return;
			lastCatalog = catalog;
			lastTerm = term;
			const oldScroll = host.scrollTop;
			host.innerHTML = '';
			const filter = normalize(term);
			const groups = new Map();
			const types = Object.keys(catalog).filter(type => type !== 'Form');
			const order = [...new Set(['Favorites', ...categories, ...types.map(type => catalog[type].Category || 'Common Controls')])];
			const priority = ['Button', 'Label', 'TextBox', 'ComboBox', 'CheckBox', 'RadioButton', 'ListBox', 'PictureBox'];
			const rank = type => normalize(type) === filter ? -2 : filter && normalize(type).startsWith(filter) ? -1 :
				priority.includes(type) ? priority.indexOf(type) : priority.length;
			types.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
			for (const type of types) {
				const cat = catalog[type].Category || 'Common Controls';
				if (filter && !normalize([type, names[type] || '', cat, t(cat)].join(' ')).includes(filter)) continue;
				for (const group of !filter && stars.has(type) ? ['Favorites', cat] : [cat]) {
					if (!groups.has(group)) groups.set(group, []);
					groups.get(group).push(type);
				}
			}
			if (!groups.size) el(host, 'div', 'prop-empty', tr('Ничего не найдено. Попробуйте «кнопка» или Button.', 'No matches. Try “button” or TextBox.'));
			for (const group of order) {
				const items = groups.get(group);
				if (!items?.length) continue;
				const hidden = !filter && folded.has(group);
				const header = button(host, '', hidden ? 'right' : 'down', t(group), () => {
					if (filter) return;
					if (hidden) folded.delete(group); else folded.add(group);
					remember();
					draw(catalog, categories, term, true);
				}, t(group));
				header.className = 'toolbox-group';
				header.setAttribute('aria-expanded', String(!hidden));
				el(header, 'span', 'group-count', items.length);
				if (hidden) continue;
				for (const type of items) {
					const desc = catalog[type];
					const name = desc.Custom?.name || desc.Type || type;
					const row = el(host, 'div', 'toolbox-row');
					const btn = el(row, 'button', 'toolbox-item');
					btn.type = 'button';
					btn.dataset.type = type;
					btn.title = tr(names[type] || name, name) + (desc.Custom ? ' · ' + desc.Custom.import : '') +
						(desc.NonVisual ? tr(' · Добавить в область компонентов', ' · Add to component tray') :
							tr(' · Щёлкните или перетащите на форму', ' · Click or drag onto the form'));
					btn.setAttribute('aria-label', name + (names[type] ? tr(' · ' + names[type], '') : ''));
					icon(btn, type);
					el(btn, 'span', 'toolbox-name', name);
					btn.addEventListener('pointerdown', e => start(e, btn, type, desc));
					btn.addEventListener('click', e => {
						if (e.detail > 1 || (btn.dataset.dragged && e.detail)) return;
						actions.add(type);
					});
					const star = button(row, '', 'star', stars.has(type) ? tr('Убрать из избранного', 'Remove from favorites') : tr('В избранное', 'Add to favorites'), () => {
						if (stars.has(type)) stars.delete(type); else stars.add(type);
						vscode.postMessage({ type: 'favorite', control: type, pinned: stars.has(type) });
						remember();
						draw(catalog, categories, term, true);
					});
					star.className = 'gf-button star';
					star.setAttribute('aria-pressed', String(stars.has(type)));
				}
			}
			host.scrollTop = force ? oldScroll : 0;
		}

		function start(e, btn, type, desc) {
			if (e.button !== 0 || drag) return;
			delete btn.dataset.dragged;
			const state = drag = { type, btn, desc, x: e.clientX, y: e.clientY };
			btn.setPointerCapture(e.pointerId);
			const move = ev => {
				if (!state.ghost && Math.hypot(ev.clientX - state.x, ev.clientY - state.y) < 4) return;
				if (!state.ghost) {
					btn.dataset.dragged = 'true';
					state.ghost = el(document.body, 'div', 'tool-ghost', desc.Custom?.name || type);
				}
				const target = actions.target(ev, desc);
				if (state.target?.el !== target?.el) {
					state.target?.el.classList.remove('drop-host');
					target?.el.classList.add('drop-host');
				}
				state.target = target;
				state.ghost.classList.toggle('outside', !target);
				Object.assign(state.ghost.style, {
					left: (ev.clientX + (target ? 0 : 10)) + 'px', top: (ev.clientY + (target ? 0 : 10)) + 'px',
					width: target && desc.DefaultW ? desc.DefaultW * actions.zoom() + 'px' : '',
					height: target && desc.DefaultH ? desc.DefaultH * actions.zoom() + 'px' : '',
				});
			};
			const finish = ev => {
				const target = state.ghost && ev?.type === 'pointerup' && actions.target(ev, desc);
				btn.removeEventListener('pointermove', move);
				btn.removeEventListener('pointerup', finish);
				btn.removeEventListener('lostpointercapture', finish);
				btn.removeEventListener('pointercancel', finish);
				state.ghost?.remove();
				state.target?.el.classList.remove('drop-host');
				drag = null;
				if (target) actions.add(type, target);
			};
			state.cancel = () => finish();
			btn.addEventListener('pointermove', move);
			btn.addEventListener('pointerup', finish);
			btn.addEventListener('lostpointercapture', finish);
			btn.addEventListener('pointercancel', finish);
		}
		return {
			draw,
			favorites(values) {
				if (!Array.isArray(values) || (stars.size === values.length && values.every(value => stars.has(value)))) return;
				stars.clear();
				for (const type of values) stars.add(type);
				remember();
				lastCatalog = null;
			},
			cancel() { if (!drag) return false; drag.cancel(); return true; },
		};
	}
	globalThis.GoFormsToolbox = { create, place };
})();
