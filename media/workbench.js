// VS Code owns the document. This module owns only the surrounding tool windows.
(function () {
	'use strict';
	const { el, icon, button, tr, t } = globalThis.GoFormsUI;

	function mount(vscode, actions) {
		const app = document.getElementById('app');
		app.innerHTML = '';
		const saved = () => vscode.getState?.() || {};
		const remember = data => vscode.setState?.({ ...saved(), ...data });
		const toolbar = el(app, 'div', '', undefined, 'canvas-toolbar');
		toolbar.setAttribute('role', 'group');
		toolbar.setAttribute('aria-label', tr('Команды конструктора', 'Designer commands'));
		const divider = () => el(toolbar, 'span', 'gf-separator');
		const command = name => actions.post({ type: 'command', name });
		const tool = (id, glyph, hint, fn, label) => button(toolbar, id, glyph, hint, fn, label);
		const toolboxName = tr('Панель элементов', 'Toolbox');
		const inspectorName = tr('Свойства и события', 'Properties and events');
		const treeName = tr('Структура формы', 'Document outline');
		tool('run-project', 'play', tr('Запустить приложение', 'Run on desktop'), () => command('run'), tr('Запуск', 'Run'));
		const more = tool('run-options', 'down', tr('Варианты запуска и сборки', 'Run and build options'), () => toggleMenu());
		more.setAttribute('aria-expanded', 'false');
		tool('build-project', 'build', tr('Собрать проект', 'Build project'), () => command('build'), tr('Сборка', 'Build'));
		tool('view-code', 'code', tr('Перейти к коду формы (F7)', 'View form code (F7)'), () => actions.post({ type: 'viewCode' }), tr('Код', 'Code'));
		divider();
		const undo = tool('undo', 'undo', t('Undo') + ' (Ctrl+Z)', () => actions.post({ type: 'undo' }));
		const redo = tool('redo', 'redo', t('Redo') + ' (Ctrl+Y)', () => actions.post({ type: 'redo' }));
		undo.disabled = redo.disabled = true;
		divider();
		const duplicate = tool('duplicate', 'copy', t('Duplicate') + ' (Ctrl+D)', actions.duplicate);
		const remove = tool('remove', 'remove', t('Delete') + ' (Del)', actions.remove);
		divider();
		const lock = tool('lock-toggle', 'lock', tr('Запретить перемещение и изменение размера', 'Lock movement and resizing'), null, tr('Закрепить', 'Lock'));
		const order = tool('taborder-toggle', 'order', tr('Щёлкайте элементы в порядке перехода по Tab', 'Click controls in Tab order'), null, tr('Порядок Tab', 'Tab order'));
		for (const b of [lock, order]) b.setAttribute('aria-pressed', 'false');
		const zoom = el(toolbar, 'select', '', undefined, 'zoom-select');
		zoom.title = tr('Масштаб просмотра формы', 'Canvas zoom');
		zoom.setAttribute('aria-label', zoom.title);
		for (const value of ['auto', 'fit', '0.5', '0.75', '1', '1.25', '1.5', '2']) {
			el(zoom, 'option', '', value === 'auto' ? tr('Авто', 'Auto') : value === 'fit' ? tr('Вписать', 'Fit') : Math.round(100 * value) + '%').value = value;
		}
		zoom.value = actions.zoom;
		const focus = tool('focus-mode', 'focus', tr('Развернуть форму или вернуть панели (Alt+0)', 'Focus on the canvas or restore panes (Alt+0)'), () => toggleFocus());
		el(toolbar, 'div', 'gf-spacer');
		const showTools = tool('toggle-tools', 'leftPanel', toolboxName + ' (Alt+1)', () => toggle('tools'));
		const showSide = tool('toggle-side', 'rightPanel', inspectorName + ' (Alt+2)', () => toggle('side'));
		divider();
		tool('switch-language', null, tr('Switch to English', 'Переключить на русский'),
			() => actions.post({ type: 'language', language: tr('en', 'ru') }), tr('EN', 'RU'));
		const help = tool('quick-help', 'help', tr('Первые шаги и сочетания клавиш', 'Getting started and keyboard shortcuts'), () => helpDialog.showModal());

		const main = el(app, 'div', '', undefined, 'main');
		const panel = (id, label) => {
			const pane = el(main, 'aside', 'tool-window', undefined, id);
			pane.setAttribute('aria-label', label);
			return pane;
		};
		function heading(parent, glyph, name) {
			const row = el(parent, 'div', 'tool-heading');
			icon(row, glyph);
			el(row, 'strong', '', name);
			return row;
		}
		function search(parent, id, label) {
			const holder = el(parent, 'div', 'gf-search');
			icon(holder, 'search');
			const input = el(holder, 'input', id, undefined, id);
			input.type = 'search';
			input.placeholder = label;
			input.setAttribute('aria-label', label);
			input.autocomplete = 'off';
			input.spellcheck = false;
			return input;
		}
		const left = panel('toolbox', toolboxName);
		const leftTitle = heading(left, 'tools', toolboxName);
		button(leftTitle, 'rescan', 'refresh', tr('Обновить элементы проекта', 'Refresh project controls'), () => actions.post({ type: 'rescanToolbox' }));
		const toolSearch = search(left, 'toolbox-search', tr('Найти элемент', 'Find a control'));
		toolSearch.addEventListener('input', () => actions.filterTools(toolSearch.value));
		toolSearch.addEventListener('keydown', e => {
			if (e.key === 'Enter' || e.key === 'ArrowDown') {
				const first = left.querySelector('.toolbox-item');
				e.preventDefault();
				e.stopPropagation();
				if (e.key === 'Enter') first?.click();
				else first?.focus();
			}
		});
		el(left, 'div', 'side-body', undefined, 'controls-panel');
		el(left, 'div', 'tool-hint', tr('Щёлкните элемент или перетащите его на форму.', 'Click a control or drag it onto the form.'));
		const leftGrip = splitter(main, left, toolboxName, 'toolsWidth', 1, 154, 360);
		const center = el(main, 'main', '', undefined, 'canvas-wrap');
		const scroll = el(center, 'div', '', undefined, 'canvas-scroll');
		scroll.tabIndex = 0;
		scroll.setAttribute('aria-label', tr('Рабочая область формы', 'Form design surface'));
		el(scroll, 'div', 'loading-form', tr('Открываем форму…', 'Opening form…'));
		const tray = el(center, 'div', '', undefined, 'component-tray');
		tray.hidden = true;
		el(tray, 'div', '', t('Components'), 'component-tray-label');
		el(tray, 'div', '', undefined, 'component-tray-items');
		const right = panel('side-panel', inspectorName);
		const rightGrip = splitter(main, right, inspectorName, 'sideWidth', -1, 252, 520);
		main.insertBefore(rightGrip, right);
		const header = heading(right, 'properties', t('Properties'));
		let reference = 'Form';
		const controlHelp = button(header, 'control-help', 'help', '', () =>
			actions.post({ type: 'documentation', topic: reference }));
		button(header, 'close-side', 'close', tr('Скрыть панель свойств', 'Hide properties'), () => toggle('side'));
		const selection = el(right, 'select', '', undefined, 'object-select');
		selection.setAttribute('aria-label', tr('Выбранный объект', 'Selected object'));
		selection.addEventListener('change', () => actions.select(selection.value));
		const modes = el(right, 'div', 'inspector-modes');
		const props = button(modes, 'mode-properties', 'properties', t('Properties') + ' (Alt+2)', () => actions.mode('properties'), t('Properties'));
		const events = button(modes, 'mode-events', 'lightning', t('Events') + ' (Alt+3)', () => actions.mode('events'), t('Events'));
		const propSearch = search(right, 'property-search', tr('Найти свойство', 'Find a property'));
		propSearch.addEventListener('input', actions.filterProperties);
		el(right, 'div', 'side-body', undefined, 'properties-panel');
		const empty = el(right, 'div', 'filter-empty', tr('Ничего не найдено', 'No matches'), 'filter-empty');
		empty.hidden = true;
		el(right, 'div', '', undefined, 'prop-help');
		const tree = el(right, 'section', '', undefined, 'outline-section');
		const treeTitle = button(tree, 'toggle-outline', 'tree', treeName, () => toggle('outline'), treeName);
		icon(treeTitle, 'down');
		const outline = el(tree, 'div', 'side-body', undefined, 'outline-panel');
		const treeGrip = splitter(right, tree, treeName, 'treeHeight', -1, 82, 460, true);
		right.insertBefore(treeGrip, tree);
		const status = el(app, 'footer', '', undefined, 'designer-status');
		const state = el(status, 'span', 'save-state');
		state.setAttribute('role', 'status');
		const hint = el(status, 'span', 'status-hint');
		const dimensions = el(status, 'span', 'dimensions');
		const scale = el(status, 'span', 'scale');
		const toasts = el(app, 'div', '', undefined, 'toast-stack');
		toasts.setAttribute('role', 'status');

		const menu = el(app, 'div', 'gf-menu');
		menu.hidden = true;
		for (const [name, ru, en, glyph] of [
			['run', 'Запустить на компьютере', 'Run on desktop', 'play'],
			['debug', 'Начать отладку', 'Start debugging', 'code'],
			['browser', 'Запустить в браузере', 'Run in browser', 'open'],
			['build', 'Собрать проект', 'Build project', 'build'],
			['prepare', 'Подготовить зависимости', 'Prepare dependencies', 'refresh'],
			['setup', 'Проверить инструменты', 'Check setup', 'ok'],
			['newForm', 'Добавить форму', 'Add form', 'add'],
			['startup', 'Назначить стартовой формой', 'Set as startup form', 'form'],
		]) {
			const text = tr(ru, en);
			button(menu, 'action-' + name, glyph, text, () => {
				toggleMenu(false);
				if (name === 'startup') actions.post({ type: 'setStartup' });
				else command(name);
			}, text);
		}
		function toggleMenu(open = menu.hidden) {
			menu.hidden = !open;
			more.setAttribute('aria-expanded', String(open));
			if (open) menu.firstElementChild.focus();
		}
		const helpDialog = guide(app, help, actions.post);
		const compact = () => window.innerWidth < 810;
		const narrow = () => window.innerWidth < 560;
		const prefs = saved();
		const visible = {
			tools: prefs.tools ?? !compact(),
			side: prefs.side ?? !narrow(),
			outline: prefs.outline ?? true,
		};
		let previousPanes = null;
		function toggleFocus() {
			if (previousPanes) {
				Object.assign(visible, previousPanes);
				previousPanes = null;
			} else {
				previousPanes = { tools: visible.tools, side: visible.side };
				visible.tools = visible.side = false;
			}
			layout();
			scroll.focus({ preventScroll: true });
		}
		function layout() {
			focus.setAttribute('aria-pressed', String(!!previousPanes));
			left.hidden = leftGrip.hidden = !visible.tools;
			right.hidden = rightGrip.hidden = !visible.side;
			treeGrip.hidden = outline.hidden = !visible.outline;
			tree.classList.toggle('folded', !visible.outline);
			treeTitle.setAttribute('aria-expanded', String(visible.outline));
			showTools.setAttribute('aria-pressed', String(visible.tools));
			showSide.setAttribute('aria-pressed', String(visible.side));
			actions.layout();
		}
		function toggle(which, on = !visible[which], save = true) {
			if (which !== 'outline' && on) previousPanes = null;
			visible[which] = on;
			if (on && narrow() && which !== 'outline') visible[which === 'tools' ? 'side' : 'tools'] = false;
			if (save) remember({ [which]: on });
			layout();
		}
		function splitter(parent, pane, label, key, direction, min, max, vertical = false) {
			const grip = el(parent, 'div', 'gf-splitter' + (vertical ? ' row' : ''), undefined, pane.id + '-resizer');
			grip.title = tr('Потяните границу. Двойной щелчок вернёт исходный размер.', 'Drag the divider. Double-click to reset.');
			grip.setAttribute('aria-label', label);
			grip.setAttribute('role', 'separator');
			grip.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical');
			grip.tabIndex = 0;
			const dimension = vertical ? 'height' : 'width';
			const pos = vertical ? 'clientY' : 'clientX';
			const current = () => pane.getBoundingClientRect()[dimension];
			function resize(value, persist) {
				const size = value ? Math.min(max, Math.max(min, Math.round(value))) : 0;
				pane.style.flexBasis = size ? size + 'px' : '';
				grip.setAttribute('aria-valuenow', String(size || Math.round(current())));
				if (persist) remember({ [key]: size });
				actions.layout();
			}
			if (saved()[key]) resize(saved()[key], false);
			grip.addEventListener('pointerdown', e => {
				if (e.button !== 0) return;
				e.preventDefault();
				grip.setPointerCapture(e.pointerId);
				grip.classList.add('dragging');
				const old = current();
				const move = ev => resize(old + direction * (ev[pos] - e[pos]), false);
				const stop = () => {
					grip.classList.remove('dragging');
					grip.removeEventListener('pointermove', move);
					grip.removeEventListener('lostpointercapture', stop);
					resize(current(), true);
				};
				grip.addEventListener('pointermove', move);
				grip.addEventListener('lostpointercapture', stop);
			});
			grip.addEventListener('dblclick', () => resize(0, true));
			grip.addEventListener('keydown', e => {
				const dir = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
				if (!dir.includes(e.key) && e.key !== 'Home') return;
				e.preventDefault();
				e.stopPropagation();
				resize(e.key === 'Home' ? 0 : current() + direction * (e.key === dir[0] ? -12 : 12), true);
			});
			return grip;
		}
		layout();
		let list = '';
		let savedState = '';
		return {
			toggle, select: actions.select,
			startPanel(host) {
				const panel = el(host, 'section', 'first-steps', undefined, 'first-steps');
				const heading = el(panel, 'div', 'first-heading');
				el(heading, 'strong', '', tr('Добавьте первый элемент', 'Add your first control'));
				button(heading, 'hide-steps', 'close', tr('Скрыть подсказку', 'Hide tip'), () => {
					remember({ hideIntro: true });
					panel.hidden = true;
					scroll.focus({ preventScroll: true });
				});
				el(panel, 'p', '', tr('Перетащите элемент на форму или нажмите Alt+1 и введите его название.', 'Drag a control onto the form or press Alt+1 to search by name.'));
				const links = el(panel, 'div', 'guide-actions');
				const add = tr('Добавить поле и кнопку', 'Add a text box and a button');
				button(links, 'insert-pair', 'add', add, actions.insertPair, add);
				const learn = tr('Первый обработчик', 'Your first handler');
				button(links, 'first-help', 'help', learn, () => helpDialog.showModal(), learn);
				return panel;
			},
			closeMenu(target) {
				if (menu.hidden || target?.closest?.('.gf-menu') || target?.closest?.('[id="run-options"]')) return false;
				toggleMenu(false);
				return true;
			},
			key(e) {
				if (helpDialog.open) return true;
				if (e.key === 'F1' && e.altKey && !e.ctrlKey && !e.metaKey) {
					e.preventDefault();
					controlHelp.click();
					return true;
				}
				if (e.target?.closest?.('.toolbox-item') && ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape'].includes(e.key)) {
					const items = Array.from(left.querySelectorAll('.toolbox-item'));
					const at = items.indexOf(e.target.closest('.toolbox-item'));
					const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 :
						e.key === 'Escape' ? -1 : at + (e.key === 'ArrowDown' ? 1 : -1);
					e.preventDefault();
					(items[Math.min(items.length - 1, next)] || toolSearch).focus();
					return true;
				}
				if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); more.focus(); return true; }
				if (e.altKey && !e.ctrlKey && !e.metaKey) {
					if (e.key === '0') toggleFocus();
					else if (e.key === '1') { toggle('tools', true, false); toolSearch.focus(); toolSearch.select(); }
					else if (e.key === '2' || e.key === '3') { actions.mode(e.key === '3' ? 'events' : 'properties'); propSearch.focus(); propSearch.select(); }
					else return false;
					e.preventDefault();
					return true;
				}
				if (e.key === 'Escape' && (e.target === toolSearch || e.target === propSearch)) {
					e.target.value = '';
					if (e.target === toolSearch) actions.filterTools('');
					else actions.filterProperties();
					scroll.focus();
					return true;
				}
				return false;
			},
			mode(showEvents) {
				props.setAttribute('aria-pressed', String(!showEvents));
				events.setAttribute('aria-pressed', String(showEvents));
				propSearch.placeholder = showEvents ? tr('Найти событие', 'Find an event') : tr('Найти свойство', 'Find a property');
				propSearch.setAttribute('aria-label', propSearch.placeholder);
			},
			history(msg) {
				if (msg.canUndo !== undefined) undo.disabled = !msg.canUndo;
				if (msg.canRedo !== undefined) redo.disabled = !msg.canRedo;
			},
			status(value) {
				if (value === savedState) return;
				savedState = value;
				state.className = 'save-state ' + value;
				state.textContent = { saving: tr('Сохранение…', 'Saving…'), saved: tr('Сохранено', 'Saved'),
					ready: tr('Готово', 'Ready'), error: tr('Ошибка', 'Error') }[value];
			},
			measure(id, rect) {
				dimensions.textContent = id + (rect.x === undefined ? '' : '    ' + rect.x + ', ' + rect.y) + '    ' + rect.w + ' × ' + rect.h;
			},
			update(model, selected, count, message) {
				duplicate.disabled = remove.disabled = !count;
				reference = selected?.type || 'Form';
				const title = tr('Справка по ' + reference, reference + ' reference') + ' (Alt+F1)';
				controlHelp.title = title;
				controlHelp.setAttribute('aria-label', title);
				const intro = document.getElementById('first-steps');
				if (intro) {
					intro.hidden = model.controls.length > 0 || !!saved().hideIntro;
					if (!intro.hidden) document.getElementById('insert-pair').disabled = model.formWidth < 100 || model.formHeight < 80;
				}
				hint.textContent = message;
				hint.title = message;
				const snippet = helpDialog.querySelector('pre');
				const receiver = model.recvVar || 'f';
				const field = model.controls.find(c => c.type === 'TextBox')?.id || 'textBox1';
				snippet.textContent = receiver + '.' + field + tr('.SetText("Привет!")', '.SetText("Hello!")');
				const obj = selected || { id: model.receiverType, w: model.formWidth, h: model.formHeight };
				dimensions.textContent = (count > 1 ? tr('Выбрано ', 'Selected ') + count : obj.id) +
					(selected && obj.w ? '    ' + obj.x + ', ' + obj.y : '') + (obj.w ? '    ' + obj.w + ' × ' + obj.h : '');
				const digest = [model.receiverType, ...model.controls.map(c => c.id + '/' + c.type)].join('|');
				if (list !== digest) {
					list = digest;
					selection.innerHTML = '';
					el(selection, 'option', '', model.receiverType + '  ·  Form').value = '';
					for (const c of model.controls) el(selection, 'option', '', c.id + '  ·  ' + c.type).value = c.id;
				}
				selection.value = selected?.id || '';
				selection.title = obj.id;
			},
			autoCollapse() {
				if (compact()) toggle('tools', false, false);
				if (narrow()) toggle('side', false, false);
			},
			scale(value) { scale.textContent = Math.round(value * 100) + '%'; },
		};
	}

	function guide(app, help, post) {
		const dialog = el(app, 'dialog', 'gf-guide');
		dialog.setAttribute('aria-labelledby', 'help-heading');
		const head = el(dialog, 'div', 'tool-heading');
		icon(head, 'help');
		el(head, 'strong', '', tr('Как собрать первую форму', 'Design your first form'), 'help-heading');
		button(head, 'close-help', 'close', tr('Закрыть', 'Close'), () => dialog.close());
		const body = el(dialog, 'div', 'guide-body');
		const steps = el(body, 'ol');
		for (const text of [
			tr('Найдите слева TextBox и Button. Перетащите их на форму или щёлкните по очереди.', 'Find TextBox and Button in the toolbox. Drag them onto the form or click each once.'),
			tr('Выберите кнопку. В свойствах справа задайте имя и текст. Имя поля в Go не должно содержать пробелов.', 'Select the button. Edit its name and text in Properties. Go field names cannot contain spaces.'),
			tr('Дважды щёлкните кнопку, чтобы открыть Click. Впишите в тело обработчика строку ниже.', 'Double-click the button to open Click. Add this line inside the handler.'),
		]) el(steps, 'li', '', text);
		el(body, 'pre', '', tr('f.textBox1.SetText("Привет!")', 'f.textBox1.SetText("Hello!")'));
		el(body, 'p', '', tr('Сохраните файл Go. Вернитесь в конструктор и нажмите «Запуск». Изменения самой формы сохраняются автоматически.', 'Save the Go file, return to the designer and click Run. Changes to the form itself are saved automatically.'));
		const links = el(body, 'div', 'guide-actions');
		for (const [topic, label] of [['designer', tr('Руководство', 'User guide')], ['controls', tr('Справочник элементов', 'Control reference')]]) {
			button(links, 'guide-' + topic, 'open', label, () => {
				dialog.close();
				post({ type: 'documentation', topic });
			}, label);
		}
		el(body, 'h3', '', tr('Быстрые команды', 'Keyboard shortcuts'));
		for (const [key, ru, en] of [
			['Alt+1 / 2 / 3', 'Элементы, свойства, события', 'Toolbox, properties, events'],
			['Alt+0', 'Развернуть форму или вернуть панели', 'Focus on the canvas or restore panes'],
			['Alt+F1', 'Справка по выбранному элементу', 'Selected control reference'],
			['F2', 'Переименовать элемент', 'Rename control'],
			['F7', 'Открыть код формы', 'Open form code'],
			['Ctrl+D', 'Дублировать выделение', 'Duplicate selection'],
			['Ctrl+Z / Y', 'Отменить или повторить', 'Undo or redo'],
			['← ↑ → ↓', 'Переместить на 1 пиксель', 'Move one pixel'],
			['Ctrl + →', 'Переместить на 8 пикселей', 'Move eight pixels'],
			['Shift + →', 'Изменить размер', 'Resize'],
			['Esc', 'Выбрать родительский контейнер', 'Select parent container'],
		]) {
			const row = el(body, 'div', 'guide-key');
			el(row, 'kbd', '', key);
			el(row, 'span', '', tr(ru, en));
		}
		dialog.addEventListener('close', () => help.focus());
		return dialog;
	}
	globalThis.GoFormsWorkbench = { mount };
})();
