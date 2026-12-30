// Shared by the form and theme editors. Translations never run on project data.
(function () {
	'use strict';
	const tr = (ru, en) => document.documentElement.lang === 'en' ? en : ru;
	const words = {
		'General': 'Основные', 'None': 'Нет', 'Set as Startup Form': 'Назначить стартовой формой', 'Tab Order': 'Порядок Tab', 'Lock Controls': 'Закрепить элементы',
		'Centre': 'По центру', 'Middle': 'По середине', 'Same width': 'Одна ширина', 'Same height': 'Одна высота',
		'Same size': 'Один размер', 'Space across': 'Равные интервалы по горизонтали', 'Space down': 'Равные интервалы по вертикали',
		'Columns and rows': 'Столбцы и строки', 'Tool tips': 'Подсказки', '(DataBindings)': 'Привязки данных',
		'Dock in Parent Container': 'Заполнить контейнер', 'Undock in Parent Container': 'Отменить заполнение',
		'Add Column': 'Добавить столбец', 'Add Row': 'Добавить строку', 'Edit Columns…': 'Изменить столбцы…',
		'Columns from a Type…': 'Столбцы из структуры Go…', 'Edit Rows and Columns…': 'Изменить строки и столбцы…',
		'Edit Items…': 'Изменить элементы…', 'Flow direction': 'Направление потока', 'Wrap contents': 'Перенос элементов',
		'Button': 'Кнопка', 'Buttons': 'Кнопки', 'Panel': 'Панель', 'Panels': 'Панели', 'Node': 'Узел',
		'Item': 'Элемент', 'Tab': 'Вкладка', 'Page': 'Страница', 'Checkbox': 'Флажок', 'Visible': 'Показывать',
		'Fixed': 'Заданная ширина', 'Fill': 'Заполнить', 'To content': 'По содержимому', "(the grid's)": 'Как у таблицы',
		'Alignment': 'Выравнивание', 'ColumnType': 'Тип ячейки', 'HeaderText': 'Заголовок', 'ReadOnly': 'Только чтение',
		'DataPropertyName': 'Поле данных', 'AutoSizeMode': 'Авторазмер', 'RowSpan': 'Строк в ячейке', 'ColumnSpan': 'Столбцов в ячейке',
		'Bold': 'Жирный', 'Italic': 'Курсив',
		'Common Controls': 'Стандартные элементы', 'Containers': 'Контейнеры',
		'Components': 'Компоненты', 'Data': 'Данные', 'Menus & Toolbars': 'Меню и панели',
		'Project Controls': 'Элементы проекта', 'Favorites': 'Избранное',
		'Properties': 'Свойства', 'Events': 'События', 'Layout and appearance': 'Вид и расположение',
		'Name': 'Имя', 'Bounds': 'Расположение и размер', 'Text': 'Текст',
		'Title': 'Заголовок', 'Form': 'Форма', 'Width': 'Ширина', 'Height': 'Высота',
		'Parent': 'Контейнер', 'Align': 'Выравнивание', 'Items': 'Элементы', 'Columns': 'Столбцы',
		'Rows': 'Строки', 'Column': 'Столбец', 'Row': 'Строка', 'Cell': 'Ячейка', 'Table': 'Таблица',
		'Pages': 'Страницы', 'Tabs': 'Вкладки', 'Nodes': 'Узлы', 'Menu items': 'Пункты меню',
		'Top': 'Сверху', 'Bottom': 'Снизу', 'Left': 'Слева', 'Right': 'Справа', 'Center': 'По центру',
		'Delete': 'Удалить', 'Add': 'Добавить', 'Edit': 'Изменить', 'Remove': 'Убрать',
		'Cut': 'Вырезать', 'Copy': 'Копировать', 'Paste': 'Вставить', 'Duplicate': 'Дублировать',
		'Bring to Front': 'На передний план', 'Send to Back': 'На задний план',
		'Undo': 'Отменить', 'Redo': 'Повторить', 'Select All': 'Выделить всё',
		'View Code': 'Перейти к коду', 'Reset': 'Сбросить', 'Cancel': 'Отмена',
	};
	const names = {
		BindingSource: 'Источник данных', Button: 'Кнопка', CheckBox: 'Флажок, галочка',
		CheckedListBox: 'Список с флажками', ColorDialog: 'Диалог выбора цвета', ColorPickerButton: 'Кнопка выбора цвета',
		ComboBox: 'Выпадающий список', ContextMenu: 'Контекстное меню', DataGridView: 'Таблица данных',
		DateTimePicker: 'Дата и время', DomainUpDown: 'Выбор из списка', FlowLayoutPanel: 'Панель с переносом',
		FolderBrowserDialog: 'Диалог выбора папки', GroupBox: 'Группа с рамкой', Label: 'Надпись, метка',
		LinkLabel: 'Ссылка', ListBox: 'Список', ListView: 'Список со столбцами', MaskedTextBox: 'Поле ввода по маске',
		MenuStrip: 'Главное меню', MonthCalendar: 'Календарь', NumericUpDown: 'Числовое поле, счётчик',
		OpenFileDialog: 'Диалог открытия файла', Panel: 'Панель', PictureBox: 'Изображение, картинка',
		ProgressBar: 'Индикатор выполнения', RadioButton: 'Переключатель', RichTextBox: 'Редактор текста',
		SaveFileDialog: 'Диалог сохранения файла', ScrollBar: 'Полоса прокрутки', ScrollBox: 'Область с прокруткой',
		SplitContainer: 'Панель с разделителем', Splitter: 'Разделитель', StatusStrip: 'Строка состояния',
		TabControl: 'Вкладки', TableLayoutPanel: 'Табличная панель', TextBox: 'Текстовое поле ввода',
		Timer: 'Таймер', ToolStrip: 'Панель инструментов', ToolTip: 'Всплывающая подсказка',
		TrackBar: 'Ползунок', TreeView: 'Дерево', ViewContainer: 'Контейнер представлений',
	};
	const t = key => Object.hasOwn(words, key) ? tr(words[key], key) : key;

	// Local paths in an 18 x 18 view box use the host's current foreground.
	const paths = {
		focus: 'M2 7V2h5M11 2h5v5M16 11v5h-5M7 16H2v-5',
		play: 'M4 2.5 15 9 4 15.5Z', down: 'M4 7 9 12 14 7', right: 'M7 4 12 9 7 14',
		add: 'M9 3v12M3 9h12', close: 'M4 4 14 14M4 14 14 4', ok: 'M2 9l5 5 9-10',
		leftPanel: 'M2 3h14v12H2zM7 3v12M4.5 6v6', rightPanel: 'M2 3h14v12H2zM11 3v12M13.5 6v6',
		undo: 'M2 8l4-4M2 8l4 4M2 8h9q5 0 5 4t-5 4', redo: 'M16 8l-4-4M16 8l-4 4M16 8H7q-5 0-5 4t5 4',
		copy: 'M6 6h9v10H6zM3 12V2h9', paste:'M6 4H3v12h12V4h-3M6 2h6v4H6zM6 9h6M6 12h4',
		remove: 'M2 5h14M4 5l1 11h8l1-11M7 5V2h4v3M7 8v5M11 8v5',
		code: 'M5 5 1 9l4 4M13 5l4 4-4 4M11 2 7 16', refresh: 'M15 7a6.3 6.3 0 1 0 0 5M15 2v5h-5',
		search: 'M13 7.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M12 12l4 4',
		lock: 'M4 8h10v8H4zM6 8V5a3 3 0 0 1 6 0v3M9 11v2',
		order: 'M2 4l2-1v5M2 8h4M11 11q3-3 4 0l-4 5h5M8 5h5v3M10 6l3 2 3-2',
		help: 'M16 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 6a2.1 2.1 0 1 1 3 2.5q-1 .5-1 1.5M9 13v.1',
		star: 'M9 1.8l2.2 4.5 5 .8-3.6 3.5.8 5L9 13.2l-4.4 2.4.8-5-3.6-3.5 5-.8Z',
		lightning: 'M10 1 3.5 10h5L8 17l6.5-10h-5Z', properties: 'M2 3h14v12H2zM2 7h14M2 11h14M8 3v12',
		tree: 'M2 3h4v4H2zM4 7v7h6M4 9h6M10 7h6v4h-6zM10 13h6v3h-6z',
		tools: 'M2 3h6v5H2zM11 3h5v5h-5zM2 11h6v5H2zM11 11h5v5h-5z',
		build: 'M10 3a5 5 0 0 0-2 6l-6 5 2 2 5-6a5 5 0 0 0 6-5l-3 3-3-3 3-3z',
		open: 'M8 4H3v11h11v-5M10 2h6v6M16 2l-8 8',
		form: 'M2 3h14v12H2zM2 7h14M4 5h1',
		Button: 'M1 4h16v10H1zM5 9h8', TextBox: 'M1 4h16v10H1zM6 6v6M5 6h2M5 12h2',
		Label: 'M2 14 6 4l4 10M4 10h4M16 14V8h-2a3 3 0 1 0 2 5',
		CheckBox: 'M3 3h12v12H3zM6 9l2 2 5-5', ComboBox: 'M1 4h16v10H1zM10 4v10M12 8l1.5 2L15 8',
		ListBox: 'M2 2h14v14H2zM5 6h8M5 9h8M5 12h6',
		RadioButton: 'M16 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M11 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
		PictureBox: 'M2 3h14v12H2zM2 13l4-5 4 4 2-2 4 4M12 6h.5',
		Timer: 'M15 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M9 10V6M9 10h3M7 1h4M9 1v3',
		ProgressBar: 'M1 6h16v6H1zM4 7v4M7 7v4M10 7v4', TrackBar:'M1 9h5m5 0h6M6 4h4v10H6z',
		TabControl: 'M2 6V3h5v3h9v9H2zM10 4h4', Panel: 'M2 3h14v12H2zM5 7h8M5 10h6',
		GroupBox: 'M4 5H2v10h14V5h-3M6 5h5', SplitContainer: 'M2 3h6v12H2zM11 3h5v12h-5z',
	};
	const alias = { DataGridView:'properties', TableLayoutPanel:'properties', BindingSource:'properties',
		TreeView:'tree', LinkLabel:'Label', MaskedTextBox:'TextBox', RichTextBox:'TextBox',
		FlowLayoutPanel:'tools', ListView:'ListBox', CheckedListBox:'CheckBox', ScrollBar:'TrackBar',
		MenuStrip:'form', DateTimePicker:'Timer', MonthCalendar:'properties', ColorPickerButton:'Button',
		NumericUpDown:'ComboBox', DomainUpDown:'ComboBox' };

	function el(parent, tag, cls, text, id) {
		const node = document.createElement(tag);
		if (cls) node.className = cls;
		if (id) node.id = id;
		if (text !== undefined) node.textContent = text;
		if (parent) parent.appendChild(node);
		return node;
	}
	function icon(parent, name) {
		const ns = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(ns, 'svg');
		svg.setAttribute('viewBox', '0 0 18 18');
		svg.setAttribute('aria-hidden', 'true');
		svg.setAttribute('class', 'gf-icon');
		const path = document.createElementNS(ns, 'path');
		path.setAttribute('d', paths[name] || paths[alias[name]] || paths.form);
		svg.appendChild(path);
		parent.appendChild(svg);
		return svg;
	}
	function button(parent, id, glyph, hint, action, label) {
		const b = el(parent, 'button', 'gf-button', undefined, id);
		b.type = 'button';
		b.title = hint;
		b.setAttribute('aria-label', hint);
		if (glyph) icon(b, glyph);
		if (label) el(b, 'span', 'gf-label', label);
		if (action) b.addEventListener('click', action);
		return b;
	}
	globalThis.GoFormsUI = { el, button, icon, tr, t, words, names };
})();
