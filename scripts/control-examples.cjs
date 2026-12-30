'use strict';
// A concrete task and a compilable snippet per control. @ expands to the
// field of a freshly added control. check-templates compiles both locales.
module.exports = tr => ({
	BindingSource: [
		'Свяжите список с данными. После изменения исходного среза вызовите ResetBindings.',
		'Connect a list to data. Call ResetBindings after changing the underlying slice.',
		'items := []string{"Go", "SQL"}\n@.SetDataSource(&items)\n@.MoveFirst()',
	],
	Button: [
		'Запускает действие по щелчку. Текст на кнопке и имя поля в Go можно менять независимо.',
		'Runs an action when clicked. The caption and the Go field name can change independently.',
		tr('@.SetText("Сохранить")', '@.SetText("Save")'),
	],
	CheckBox: [
		'Используйте для независимого выбора. Проверяйте Checked() в обработчике CheckedChanged.',
		'Offer an independent yes/no choice. Read Checked() in CheckedChanged.',
		'@.SetChecked(true)\nif @.Checked() {\n\tmf.SetText(@.Text())\n}',
	],
	CheckedListBox: [
		'Показывает список с несколькими отметками. Для получения выбранных строк вызовите CheckedItems().',
		'Shows multiple choices with check boxes. Use CheckedItems() to get the marked rows.',
		'@.SetItems([]string{"Go", "SQL"})\n@.SetChecked("Go", true)',
	],
	ColorDialog: [
		'Открывает палитру. Работайте с выбранным цветом внутри функции обратного вызова.',
		'Opens a palette. Use the chosen color inside the callback.',
		'@.Show(mf.Form, func(c goforms.Color) {\n\tmf.SetBackColor(c)\n})',
	],
	ColorPickerButton: [
		'Открывает палитру по нажатию. Для реакции на выбор создайте обработчик ColorChanged.',
		'Opens a palette when clicked. Handle ColorChanged to react to the selection.',
		tr('@.SetDialogTitle("Цвет фона")', '@.SetDialogTitle("Background color")'),
	],
	ComboBox: [
		'Выбор одного значения из раскрывающегося списка. Сначала задайте варианты, затем начальный выбор.',
		'Choose one value from a drop-down. Supply the items before selecting the initial value.',
		'@.SetItems([]string{"CSV", "JSON"})\n@.SetSelectedIndex(0)',
	],
	ContextMenu: [
		'Добавьте пункты в свойствах меню. Затем укажите это меню в свойстве contextMenu нужного элемента. В примере на форме есть button1.',
		'Edit the menu items, then assign the menu to a control through contextMenu. This example also needs button1.',
		'mf.button1.SetContextMenu(@)',
	],
	DataGridView: [
		'Показывает записи по столбцам. Для примера создайте два столбца. При привязке к BindingSource изменяйте исходные записи.',
		'Displays records in columns. Create two columns for this example. When bound to a BindingSource, edit the underlying records.',
		'@.SetReadOnly(true)\n@.AddRow("Go", "95")\n@.SelectCell(0, 0)',
	],
	DateTimePicker: [
		'Позволяет выбрать дату. Value() возвращает time.Time. В примере используется стандартный пакет time.',
		'Picks a date. Value() returns a time.Time. This example imports the standard time package.',
		'@.SetValue(time.Now())\nmf.SetText(@.Value().Format("02.01.2006"))',
	],
	DomainUpDown: [
		'Перебор текстовых вариантов стрелками. Установите индекс после заполнения списка.',
		'Step through text choices with arrows. Set an index after filling the list.',
		'@.SetItems([]string{"A", "B", "C"})\n@.SetSelectedIndex(1)',
	],
	FlowLayoutPanel: [
		'Автоматически располагает дочерние элементы по порядку. Включите перенос для переменной ширины окна.',
		'Arranges child controls in order. Enable wrapping for resizable windows.',
		'@.SetSpacing(8)\n@.SetWrapContents(true)',
	],
	FolderBrowserDialog: [
		'Предлагает выбрать каталог. При отмене ok равен false. Не используйте путь до завершения выбора.',
		'Choose a folder. Cancellation sets ok to false. Wait for the callback before using the path.',
		'@.Show(mf.Form, func(path string, ok bool) {\n\tif ok {\n\t\tmf.SetText(path)\n\t}\n})',
	],
	Form: [
		'Главное или дополнительное окно. Выберите пустое место на форме, чтобы изменить заголовок и клиентскую область. Для начальной загрузки данных используйте Load.',
		'A main or secondary window. Click the background to change its title and client area. Use Load to populate initial data.',
		'mf.SetClientSize(720, 440)\nmf.CenterOnScreen()',
	],
	GroupBox: [
		'Объединяет связанные элементы под заголовком. Перетаскивайте элементы внутрь рамки.',
		'Groups related controls under a caption. Drag child controls inside the border.',
		tr('@.SetText("Контакты")', '@.SetText("Contacts")'),
	],
	Label: [
		'Выводит подпись или результат. Обновляйте текст после вычисления или проверки ввода.',
		'Displays a caption or result. Update its text after a calculation or validation.',
		tr('@.SetText("Готово")', '@.SetText("Ready")'),
	],
	LinkLabel: [
		'Показывает ссылку. Задайте адрес в коде или обработайте LinkClicked для действия внутри программы.',
		'Displays a link. Set its URL in code or handle LinkClicked for an in-app action.',
		'@.SetURL("https://github.com/Go-Forms/GoForms")',
	],
	ListBox: [
		'Список с одним выбранным элементом. До обращения к строке проверьте, что SelectedIndex() не равен −1.',
		'A single-selection list. Check for SelectedIndex() == -1 before accessing a row.',
		'@.SetItems([]string{"Go", "SQL"})\n@.SetSelectedIndex(0)',
	],
	ListView: [
		'Показывает список по столбцам. Задайте два столбца в свойствах, затем добавляйте строки.',
		'Shows a list in columns. Define two columns in Properties before adding rows.',
		'@.AddRow("Go", "95")\n@.SetColumnWidth(0, 180)',
	],
	MaskedTextBox: [
		'Направляет ввод по маске. Для проверки заполнения используйте IsMaskCompleted(). Проверку допустимого значения выполняйте отдельно.',
		'Guides input with a mask. Use IsMaskCompleted() to check completion. Validate the value separately.',
		'if @.IsMaskCompleted() {\n\tmf.SetText(@.Text())\n}',
	],
	MenuStrip: [
		'Главное меню окна. В свойствах добавьте разделы, вложенные пункты и обработчики Click. Для новой формы конструктор подключает меню сам.',
		'The window menu bar. Add top-level menus, nested items and Click handlers in Properties. The designer attaches a new menu automatically.',
		'mf.SetMainMenu(@)',
	],
	MonthCalendar: [
		'Показывает календарь на месяц. Значение можно задать из пакета time.',
		'Displays a month at a time. Set its date using the standard time package.',
		'@.SetValue(time.Now())\nmf.SetText(@.Value().Format("2006-01-02"))',
	],
	NumericUpDown: [
		'Числовой ввод с шагом. Перед установкой значения задайте допустимые границы.',
		'Numeric input with a step. Choose the permitted range before setting a value.',
		'@.SetMin(0)\n@.SetMax(100)\n@.SetIncrement(5)\n@.SetValue(50)',
	],
	OpenFileDialog: [
		'Предлагает выбрать файл. Читайте его после подтверждения выбора. Обработайте ошибку чтения отдельно от отмены.',
		'Asks for a file. Read it after confirmation and handle read failures separately from cancellation.',
		'@.Show(mf.Form, func(path string, ok bool) {\n\tif ok {\n\t\tmf.SetText(path)\n\t}\n})',
	],
	Panel: [
		'Контейнер без заголовка. Координаты дочерних элементов отсчитываются от его начала.',
		'An untitled container. Its children use coordinates relative to the panel.',
		'@.SetPadding(goforms.NewPadding(8))\n@.SetDock(goforms.DockFill)',
	],
	PictureBox: [
		'Выберите изображение в свойствах, чтобы встроить его в программу. LoadFile загружает файл по пути во время работы.',
		'Choose the image in Properties to embed it in the application. LoadFile uses a runtime path.',
		'@.LoadFile("logo.png")',
	],
	ProgressBar: [
		'Показывает ход операции. После изменения диапазона задайте значение внутри него.',
		'Shows progress. Set a value within the selected range.',
		'@.SetRange(0, 100)\n@.SetValue(75)',
	],
	RadioButton: [
		'Переключатель для выбора одного варианта. Свяжите взаимоисключающие кнопки через RadioButtonGroup.',
		'Select one of several alternatives. Link mutually exclusive choices with a RadioButtonGroup.',
		'@.SetChecked(true)',
	],
	RichTextBox: [
		'Показывает форматированный текст. Для журнала добавляйте строку и прокручивайте вниз.',
		'Displays formatted text. Append a line and scroll to the bottom for a log.',
		'@.AppendText("OK\\n")\n@.ScrollToBottom()',
	],
	SaveFileDialog: [
		'Предлагает имя выходного файла. Записывайте данные после подтверждения и проверяйте ошибку WriteAll.',
		'Suggests an output name. Write after confirmation and check the error from WriteAll.',
		'@.DefaultFileName = "results.csv"\n@.Show(mf.Form, func(path string, ok bool) {\n\tif ok {\n\t\tmf.SetText(path)\n\t}\n})',
	],
	ScrollBar: [
		'Полоса прокрутки с числовым значением. Используйте ValueChanged для синхронизации с содержимым.',
		'A scrollbar with a numeric position. Use ValueChanged to synchronize the content.',
		'@.SetRange(0, 100)\n@.SetSmallChange(5)\n@.SetValue(20)',
	],
	ScrollBox: [
		'Прокручиваемая область. Размер содержимого может превышать видимую часть.',
		'A scrollable area. Its content size can exceed its viewport.',
		'@.SetContentSize(800, 1200)\n@.ScrollToTop()',
	],
	SplitContainer: [
		'Делит область на две панели. Выберите Panel1 или Panel2 при размещении. Положение перегородки задаётся долей от 0 до 1.',
		'Divides an area into two panes. Choose Panel1 or Panel2 for each child. The divider takes a ratio from 0 to 1.',
		'@.SetSplitterDistance(0.35)',
	],
	Splitter: [
		'Регулирует соотношение двух областей. Перемещайте разделитель на форме или задайте долю в коде.',
		'Adjusts the proportions of two areas. Drag the divider or set its ratio in code.',
		'@.SetSplitterDistance(0.5)',
	],
	StatusStrip: [
		'Строка состояния. Добавьте панели в свойствах или создайте дополнительную панель в коде.',
		'A status bar. Define panels in Properties or add an extra one in code.',
		tr('@.AddPanel("Готово")', '@.AddPanel("Ready")'),
	],
	TabControl: [
		'Разносит группы элементов по вкладкам. Индекс первой вкладки равен нулю.',
		'Organizes controls in tabs. Tab indices begin at zero.',
		tr('@.AddTab("Отчёт")\n@.SetSelectedIndex(0)', '@.AddTab("Report")\n@.SetSelectedIndex(0)'),
	],
	TableLayoutPanel: [
		'Располагает элементы по ячейкам. Укажите сначала столбец, затем строку. Индексы начинаются с нуля. В примере нужна свободная первая ячейка.',
		'Arranges controls in cells. Specify column, then row, starting at zero. This example needs a free first cell.',
		tr('@.AddControlAt(goforms.NewLabel("Имя"), 0, 0)', '@.AddControlAt(goforms.NewLabel("Name"), 0, 0)'),
	],
	TextBox: [
		'Поле ввода. Подсказка исчезает при наборе. Прочитайте ввод через Text() или замените его через SetText().',
		'An input field. The placeholder disappears on typing. Read with Text() and write with SetText().',
		tr('@.SetPlaceholder("Введите имя")\n@.SetText("")', '@.SetPlaceholder("Enter your name")\n@.SetText("")'),
	],
	Timer: [
		'Вызывает Tick через заданное число миллисекунд. Подключите обработчик до запуска. При закрытии формы остановите таймер через Stop().',
		'Raises Tick at a millisecond interval. Wire the handler before starting. Call Stop() when closing the form.',
		'if !@.Enabled() {\n\t@.Start()\n}',
	],
	ToolStrip: [
		'Панель команд. Обработчик кнопки панели не принимает аргументов.',
		'A command bar. A toolbar button callback takes no parameters.',
		tr('@.AddButton("Закрыть", mf.Close)', '@.AddButton("Close", mf.Close)'),
	],
	ToolTip: [
		'Подсказка при наведении. Выберите целевой элемент и укажите текст. В примере на форме есть button1.',
		'Hover text. Select the target control and enter the hint. This example also needs button1.',
		tr('@.SetToolTip(mf.button1, "Сохранить запись")', '@.SetToolTip(mf.button1, "Save record")'),
	],
	TrackBar: [
		'Позволяет выбрать число ползунком. ValueChanged сообщает об изменении.',
		'Selects a number with a slider. Handle ValueChanged to respond to changes.',
		'@.SetRange(0, 100)\n@.SetValue(35)',
	],
	TreeView: [
		'Показывает иерархию. Передайте nil для корня, затем ссылку на родителя для дочернего узла.',
		'Shows a hierarchy. Pass nil for a root, then its reference for a child node.',
		tr('root := @.AddNode(nil, "Проект")\n@.AddNode(root, "Формы")', 'root := @.AddNode(nil, "Project")\n@.AddNode(root, "Forms")'),
	],
	ViewContainer: [
		'Объединяет несколько страниц в одной области. Для последовательного перехода используйте SelectNext и SelectPrevious.',
		'Hosts multiple pages in one area. Move through them with SelectNext and SelectPrevious.',
		tr('@.AddPage("Итоги")\n@.SetSelectedIndex(0)', '@.AddPage("Summary")\n@.SetSelectedIndex(0)'),
	],
});
