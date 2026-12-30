# Changelog

## 0.14.0

### Для первой формы и работы на скорость

- Панель элементов слева, форма в центре, свойства, события и структура справа. Ширину панелей можно менять. По Alt+0 форма занимает всю рабочую область. Поиск понимает русские и английские названия.
- В «Быстром старте» выберите папку и введите имя проекта. Поле и кнопку можно добавить одним действием. Двойной щелчок открывает обработчик.
- Alt+1, Alt+2 и Alt+3 переводят курсор к поиску элемента, свойства или события. Alt+F1 открывает раздел выбранного элемента в едином руководстве. В нём есть справка по 44 типам и примеры Go.
- Русский выбран по умолчанию. Переключатель EN/RU меняет язык конструктора. При создании проекта на выбранном языке доступны тексты интерфейса, примеры и инструкции.
- Новый шаблон «Участники соревнования» включает таблицу, поиск, сортировку, карточку записи, проверку ввода и CSV. Все пять шаблонов используют GoForms v0.5.0. Зависимости можно заранее загрузить для работы без сети. В редакторе доступны 45 заготовок Go.
- В свойствах формы можно выбрать кнопки для Enter и Esc и включить перехват клавиш. Появились события для проверки ввода и ошибок привязки данных. В старых проектах настройки зависят от версии GoForms.
- Конструктор переиспользует запущенный процесс Go. Последовательные правки применяются по порядку. Отмена проверяет версию каждого изменяемого файла и сохраняет посторонние правки. Переименование и переход к обработчикам учитывают несколько файлов одной формы.
- Исправлены изменение размера за углы, выбор вложенных элементов, работа сочетаний с русской раскладкой, отладка и завершение настольного приложения. Удалены недоступные события формы.

### English

- A resizable Toolbox, canvas, Properties, Events and form outline. Search in English or Russian, pin favorites and use Alt+0 for a full-width canvas.
- Choose Quick Start, add a text box and a button in one action, then double-click to open the handler. Alt+1, Alt+2 and Alt+3 focus search. Alt+F1 jumps straight to the current control in a single offline manual with 44 types.
- Russian is the default. Choose EN in the designer or run GoForms → Language / Язык for English. New project text, examples and guides follow your selection.
- Five GoForms v0.5.0 starter projects including Contest participants with validation, filtering, sorting and CSV files. Prepare dependencies in advance for offline work. Use 45 Go snippets in the editor.
- Assign Enter and Escape buttons, preview keyboard input and handle binding errors in compatible projects. Older projects hide unsupported settings.
- Editing reuses a Go process per form. Queued actions and conflict checks protect manual edits. Renaming and event navigation cover forms split across multiple files.
- Improved resizing, nested selection, keyboard layouts, debugging and stopping desktop apps. Removed unavailable form events.

## 0.13.0

What the NetForms designer learned, brought back to GoForms.

The two designers grew from the same webview, and the .NET one has since
gone further: a canvas that knows what a table and a flow do with their
controls, a clipboard, the Visual Studio context menu, smart tags, a document
outline, the visual property editors. Most of it carries over unchanged in
spirit - the Go tool does the writing, as it always has - and this release
carries it over.

### On the canvas

- **Copy, cut, paste and duplicate** (Ctrl+C / Ctrl+X / Ctrl+V / Ctrl+D).
  A copy carries everything inside the copied controls - a panel's children,
  a table's cells, a grid's columns, a toolbar's buttons - and pastes into
  another form too. A pasted control keeps its name when it is free, cascades
  down and right instead of landing exactly on what is there, and keeps its
  event handlers only in the form it came from, where those methods exist.
- **A right-click menu**, as Visual Studio's: View Code, the clipboard,
  Bring to Front and Send to Back, select the container, Lock, Tab Order, Set
  as Startup Form; on a table, inserting and deleting its columns and rows
  where the mouse is.
- **A selection rectangle** on the form, or inside a selected container -
  which then moves by its ✥ glyph. Ctrl+A selects the container's controls.
- **The arrow keys** nudge the selection (Ctrl: by eight), Shift resizes it.
  **Escape** goes up to the container, then the form.
- **Double-click** wires a control's default event - Click, TextChanged,
  CheckedChanged, a timer's Tick, the form's Load - and opens the handler, or
  opens the one already wired.
- **Snapping** to the neighbours' edges and centres and the container's
  padded sides, for a resize as well as a move; Alt drags freely. Format
  gains Middle, Same size, and equal spacing across and down.
- **Bring to Front / Send to Back** reorder the AddControl calls, which is
  what z-order is here - the child added last is drawn on top - and, as in
  WinForms, the docking order too.
- **A form's Shown event** (GoForms v0.4.0), raised once after Load the
  first time the form is on screen, is in its events list.
- **The side panel resizes** by its left edge, as the Visual Studio
  property window does, and remembers its width; a double-click puts it back.
  The column and menu item editors had been squeezed into 270 pixels.

### Panels laid out the way they run

- A **FlowLayoutPanel**'s controls are drawn where the flow puts them, not
  at their own coordinates; a drop marks where in the order it goes, and the
  arrow keys move a control back and forth.
- A **TableLayoutPanel** is laid out by cells. The designer reads
  `AddControlAt`/`AddControlSpanning` and `SetColumnStyle`/`SetRowStyle` -
  before, a control added to a cell vanished from the model altogether - and
  writes them: a drop goes to the cell under the mouse, swapping with the
  control there; the boundaries between tracks drag to resize them; a
  **Columns and rows** group edits each one's Absolute, Percent or AutoSize
  size and inserts, deletes and reorders them, the controls going along; a
  control in a table has a **Cell** group with its column, row and spans.
- A **SplitContainer**'s splitter drags to set SplitterDistance.
- Both panels are ports of the framework's own layout, checked against the
  fixture GoForms' new `TestGoldenPanelLayout` writes.

### In the property panel

- **Visible, Enabled, ForeColor, BackColor, Font and Padding** on every
  control, and BackColor and Padding on the form - the framework has had them
  all along. A hidden control is drawn faded, a disabled one greyed; colours
  and fonts show on the controls GoForms applies them to.
- **Visual editors**: Anchor as a bar to each side, Dock as its six places,
  a colour palette with a picker and the hex value, a font's family, size and
  style together.
- A property the file sets is **bold, with ↺** to reset it - which deletes the
  line that sets it.
- The box under the panel says **what the property or event** under the mouse
  does, for every one of them.
- The type's own properties and the ones every control has are in separate
  groups, and a rebuild of the panel keeps the field you were typing in.
- **Smart tags**: the ◂ on a selected control opens its tasks - Dock in
  Parent Container, Add or Remove Tab, Add and Edit Columns, Edit Items, a
  table's Add Column and Add Row, a flow's direction.

### Menus, tips, data, pictures

New projects get framework **v0.4.0**, which these need.

- **MenuStrip and ContextMenu** are in the toolbox (Menus & Toolbars) and
  land on the tray. Their items are edited as a tree - nest with ⇥ and ⇤,
  separators, a click handler per item, ✓ to disable one - and written as
  the one expression GoForms builds a menu with. The form's MenuStrip is
  drawn as its menu bar above the canvas and set with SetMainMenu; every
  control has a **contextMenu** property naming a ContextMenu of the form.
- **ToolTip** is an extender, as in WinForms: with one on the tray, every
  control's panel has a "ToolTip on toolTip1" box.
- **Data binding**: a **BindingSource** on the tray is what a DataGridView's,
  a ListBox's or a ComboBox's **dataSource** names; a list's
  **displayMember** is the field it shows; each grid column has the field it
  shows; and a **(DataBindings)** group ties a TextBox's Text, a CheckBox's
  Checked or a NumericUpDown's Value to a field of the current record. The
  grid's smart tag makes its columns **from a type** of the project, one
  per exported field. The records are given in code:
  `mf.bindingSource1.SetDataSource(customers)`.
- **Pictures**: **…** beside a PictureBox's `image` or the form's `icon`
  picks a file, copies it into the form's `resources/` folder and embeds it
  with go:embed, so it travels inside the binary. The canvas draws it.
- **✕** beside a wired event unwires it; the method stays in the code.
- Deleting a ToolTip, a ContextMenu or a BindingSource takes the lines that
  name it out of every control's block, and a component added after the
  controls that use it is moved above them - it has to exist first.

### DataGridView

- **A column is picked by clicking its header** on the canvas (or ⚙ in the
  Columns list), and the panel edits that column: HeaderText, ColumnType,
  DataPropertyName, **Width**, **AutoSizeMode**, **Alignment**,
  **ReadOnly** and Visible. The canvas sizes each column by its own width and
  mode, as the grid does - checked against GoForms' golden fixture, which now
  has mixed-mode cases - and aligns its text.
- **allowUserToAddRows** draws the row for new records (*) below the others;
  typing into it at runtime adds a row - on a bound grid, a record appended
  to the slice the BindingSource was given by pointer. **allowUserToDeleteRows**
  lets Delete remove the selected row. Their events, UserAddedRow,
  UserDeletingRow (cancellable) and UserDeletedRow, are in the Events list.

### Elsewhere

- **Outline**: a third tab shows the form as a tree, front-most first, with
  a split container's halves and a tab control's pages; drag a control onto a
  container to move it in, or above and below another to change the z-order.
- **The project's own controls** are in the toolbox: a type embedding a
  GoForms control, with a `NewX()` or `NewX(w, h)` constructor, found by
  reading the module's source. They are written with their import, read back
  and edited like any control, and drawn as a placeholder.
- **New Form** offers a dialog, an About box, a login form and a splash
  screen besides the empty form.
- **GoForms: Set as Startup Form** points `goforms.Run` in main.go at the
  form, swapping the imports.
- **GoForms: Check for Updates** asks Go whether the framework your projects
  use, or Go itself, has a newer release, and updates what you tick. It runs
  only when asked, or daily with `goforms.checkForUpdates` (off by default).

### Fixed

- **Undo restored only half a rename.** Renaming a control rewrites the
  hand-written file as well, but the designer's history only kept the
  designer file, so Ctrl+Z left MainForm.go using the new name - and the
  project no longer compiled. A history step now holds every file of the
  form, and wiring an event is undoable too.
- **The designer wrote under unsaved changes.** With MainForm.go open and
  modified, a rename or a new handler stub was written to disk underneath the
  editor, which then offered to overwrite one with the other. The form's open
  files are saved first.
- **An import nothing uses any more is removed**: deleting the last date
  picker left `"time"` imported, which does not compile.
- CheckBox's and RadioButton's `checked` is declared a bool.

A test now builds what the tool writes - every control type with every
property set - against GoForms itself, and CI runs it.

## 0.12.6

Cyrillic in the browser.

Typing in a Russian layout in a WebAssembly build produced nothing at all - not
a wrong character, nothing - and no error anywhere to say why. The same was
true of Greek, Hebrew and every accented Latin character.

The cause was three levels down, in the browser shim Fyne uses for its GLFW
calls. Its `keydown` handler has to tell a printable key from a named one:
`KeyboardEvent.key` is `"a"` for one and `"Enter"` or `"ArrowLeft"` for the
other. It did that with `len(keyStr) == 1` - a length in **bytes**, which only
agrees with "one character" for ASCII. `"ф"` is two bytes and `"€"` is three,
so both failed the test and the character callback never fired.

New projects now build against
[Go-Forms/glfw-js](https://github.com/Go-Forms/glfw-js), that shim with the
one-line fix, through a `replace` in their `go.mod`. It changes nothing for a
desktop or Android build - the shim is only compiled for `js/wasm` - and the
fix carries nothing fork-specific, so it can go upstream as it stands.

An existing project needs the same line added to its own `go.mod`:

```
replace github.com/fyne-io/glfw-js => github.com/Go-Forms/glfw-js v0.4.1
```

## 0.12.5

The form's own properties and events.

Clicking the form's background gave you its title and its size, and that was
all the designer knew about it - so making a window non-resizable, centring it
on screen, or wiring `Load` meant leaving for the text editor, on a form the
designer otherwise owns.

The panel now shows the Form's properties and events through the same two
builders every control uses, from a descriptor the tool serves alongside the
catalog. It is not a palette entry - a form cannot be added to a form - so the
toolbox skips it by name.

`Closing` carries a `*CancelEventArgs`, and the generated stub gets that type
rather than a plain `EventArgs`: a handler that cannot say no is not a closing
handler. Form settings are written above the controls, where a hand-written
file puts them, so a `Load` handler is never wired after half the form has
already been built.

## 0.12.4

Grid columns, in the designer.

Framework v0.3.0 gave a `DataGridView` column a *kind* - text, button or
checkbox - and let a column carry data without being drawn. The designer still
saw a grid as a flat list of captions, so none of it was reachable without
leaving for the text editor.

Columns now have their own editor rather than sharing the one-per-line Items
box: a row each, with the caption, a kind, a visibility toggle, and - for a
button column - the caption its buttons carry. Leaving that empty uses each
cell's own value, which is what lets one column say "Approve" on one row and
"Revoke" on the next. Rows reorder by dragging, as collections do.

The canvas follows: a hidden column is not drawn, a button column draws
buttons and a checkbox column draws ticks. Row data stays indexed by column,
so hiding one does not shift the cells of the columns after it - on the canvas
or at runtime.

Hiding is a runtime property too, not only a design-time one:

```go
mf.grdOrders.SetColumnHidden(0, true)       // and false to bring it back
hidden := mf.grdOrders.ColumnHidden(0)
id := mf.grdOrders.Cell(row, 0)             // still readable while hidden
col := mf.grdOrders.ColumnByName("ID")      // find it without hardcoding 0
```

## 0.12.3

Four ways the designer could write a project that did not build, and the
framework release that goes with them.

### A form that would not load

`initializeComponent` runs top to bottom, and a control is parented by a call
on its container - `mf.grpBox.AddControl(mf.btnOne)`. Nothing kept the two in
that order. Adding a control appends its block at the end of the method and
dragging it into a container rewrites one line, so the ordinary way of working
- drop the controls, drop a GroupBox around them, drag them in - wrote the
`AddControl` call above the line that creates the GroupBox. It read fine in
the designer, because the designer reads the parent off that same line; it was
a nil dereference the first time the form loaded.

Every write now ends by putting each control's block back after its parent's,
by permuting the blocks among the positions they already occupy. A file that
is already in order is left byte-for-byte alone, so this does not churn diffs,
and only blocks move: statements the tool does not model stay exactly where
they are. Where the permutation cannot be done blindly - blocks interleaved
with each other, or a hand-written line like a radio group's `Add` that names
a control and would end up on the wrong side of it - the file is left
untouched rather than rearranged into something subtly different.

**GoForms: Tidy Designer File** performs the same repair, for the forms an
earlier release already broke, and reports what it moved. A control added to a
non-empty `initializeComponent` also gets a blank line above it now, so blocks
are separable by eye as well as by the tool.

### Deleting a container

Deleting one deleted the container and nothing else, so its children were left
calling `AddControl` on a field that had just been removed - a file that does
not compile at all, from pressing Delete on a GroupBox. The canvas had assumed
all along that the tool cascaded; it says so in a comment. Now it does. The
whole subtree goes, at any depth, including controls standing on a tab page,
and a radio group stops naming a button that is no longer there.

### Renaming a control

Renaming moved the field, every reference in the designer file, and the
handler *methods* in the hand-written half - but not the references to the
control in that half. Since a handler almost always uses the control it
belongs to, `mf.btnGreet.SetEnabled(false)` was left pointing at a name that
no longer existed. Both halves are now renamed together, receiver by receiver,
so a file that spells it `mf` in one method and `f` in the next is handled and
another type's field of the same name is not.

A control also can no longer be named after something the form already has.
The designer's receiver embeds `goforms.Form`, so a field called `AddControl`
or `Close` or `Text` hides the member it is named after - quietly, with the
error landing on some other line. Naming one of those is refused, with a
sentence saying why, and **add** now validates the identifier the way rename
always has instead of writing a broken file and discovering it on the next
operation.

### DateTimePicker and MonthCalendar

Both are seeded with `time.Now()`, and the tool did not manage imports - so
dropping either from the palette produced a file that did not compile until
you added `"time"` by hand. A control type now declares the packages its
constructor needs and **add** brings them along in the same atomic batch.

`MonthCalendar`'s default size was also wrong: it was 240 tall where one month
grid needs 271, and Fyne draws a calendar clipped rather than scrolled, so the
last row of days sat outside the control where nothing could click it.

### Grid events

`CellClick`, `SelectionChanged` and `CellValueChanged` carry a cell, not a
bare `EventArgs`, and the catalog did not say so - so the handler stub written
for any of them had the wrong parameter type and did not satisfy `Handle`.
Wiring one of those events stopped the project compiling. New projects also
get framework **v0.3.0**, which adds button and checkbox columns, hidden
columns, and fixes both date pickers.

## 0.12.2

Edit verion in templates: v0.1.0 -> v0.2.0

## 0.12.0

Four things the designer could not do at all, rather than four things it did
awkwardly.

### The component tray

The framework has nine things that belong to a form without being on it. The
designer modelled none of them: the toolbox held only what could be drawn, so
a Timer meant leaving for the text editor, and the property panel and the
rename-everything machinery might as well not have existed for it.

There is now a tray below the form, as in the Visual Studio designer, holding
`Timer`, `OpenFileDialog`, `SaveFileDialog`, `FolderBrowserDialog` and
`ColorDialog`. They select, rename, configure and delete like any control.

Getting there meant teaching the tool three shapes it had never written.
A component has no bounds and no `AddControl`, so what closes its block is the
last statement that mentions it - get that wrong and deleting one leaves
statements behind referring to a field that no longer exists. A dialog's
`Title` is an exported field, not a setter, so properties can be assignments.
And a Timer's `Enabled` is `Start()`/`Stop()` rather than a value, so a bool
can be a bare call: true writes the line, false deletes it, and the call goes
last so a timer is never started before its `Tick` is wired.

Each property now has exactly one writer - setter, field, bare method or
constructor argument - and a test says so for every type in the catalog. Two
writers for one property is how a file comes to hold two values for it.

### F5

A new project got a `tasks.json` and no `launch.json`, so F5 opened the
"select a debugger" quick pick. Debugging is where a debugger earns its keep
in a GUI app - a breakpoint in a Click handler stops with the form still on
screen - so it should be the key it is everywhere else. New projects ship with
the configurations; **GoForms: Add Debug Configuration** adds them to an
existing one, through VS Code's own `launch` settings so it merges with
whatever is already there rather than overwriting it. **GoForms: Debug** and
the bug icon on the designer's toolbar start a session, and both say plainly
if the Go extension - which supplies the debugger - is not installed.

### Russian

Every command title, setting description, walkthrough step and welcome button
now has a Russian version, in `package.nls.ru.json`. It follows VS Code's
display language and has no setting of its own. A test keeps the two files in
step - a missing key falls back to English silently, so a half-finished
translation looks finished until you hit the gap - and checks that no
translation has altered a `command:` link, which would turn a button into
nothing.

### Zoom, Lock, Tab order

Three modes above the canvas, from the Visual Studio Layout and View menus.

**Zoom** draws the form at 50-200% or fits it to the window. The canvas is
scaled with a CSS transform, which means every mouse delta arrives in screen
pixels while the model is in form pixels; there are four places that convert
between them and missing any one makes controls run away from the cursor at
every zoom but 100%. The drag, the resize, the form resize and the drop-target
arithmetic are each tested at a scale rather than only at 1.

**Lock** refuses every drag and resize while leaving selection alone, which is
the difference between locking a layout and making it read-only.

**Tab order** numbers the controls where they sit and turns a click into "this
one is next", instead of setting `tabIndex` one spin box at a time with the
whole sequence held in your head.

## 0.11.0

0.10.0 gave the extension the ability to build for three targets. This release
is about the gaps that left: a build with no run, a theme you could only
choose at creation time, a first window with nothing in it, and the typing the
canvas was never going to cover.

### Run, not just build

**GoForms: Run in Browser (WebAssembly)** compiles, serves and opens, in one
command. The desktop has had a single Run since the beginning; a browser build
had a Build and a Serve and it was on you to remember they went together - and
to remember why, since a `.wasm` opened from the disk fails in a way that
looks like a broken build rather than a browser rule.

**GoForms: Run…** asks which of the three targets and then does the whole
thing, and it is on the status bar, on the left, whenever the window holds a
Go module. **GoForms: Stop the WebAssembly Server** closes the local server
without closing the window; it reports how many were running, because a
command that says it stopped something when it did not is worse than no
command.

### A first window that says what to do

An empty VS Code window used to say nothing about this extension. The
Explorer's welcome screen now has a **Create GoForms Project** button - in an
empty window, and in a folder with no Go module in it - and there is a
four-step walkthrough under Help → Get Started covering the project layout,
the designer, the two halves of a form, and the build targets. Its pages are
markdown that ships with the extension, so they open with no connection.

### A theme after the fact

The project wizard asks how the app should look, and a project that answered
"the default" had no way back: the theme editor edits `<name>-styles.go`, and
there was nothing to open. **GoForms: New Theme…** - on a folder's right-click
menu in the Explorer, beside New Form - writes that file from the same
starting points the wizard offers, and adds the `SetTheme` call to `main()`.
Without that call the file is written and ignored, which is worse than not
having it; if `main.go` is not shaped the way the templates write it, the
command says so rather than guessing at an edit.

### Snippets

35 of them, all prefixed `gf`. A form and its `main()`, a handler with the
right `EventArgs` type and the `.Handle(…)` that connects it, one per control,
the containers, the dialogs, the menu, toolbar, status bar and context menu, a
timer, and the two form events. Each control snippet writes all three lines a
control needs - construct, place, add - because a control that is constructed
and never added is the mistake that produces a form with nothing on it.

### F7 and Shift+F7

A form is two files whose names differ by eleven characters. Visual Studio
binds F7 to the code and Shift+F7 to the designer, and people who have used it
reach for those keys without thinking. Now they work. F7 on a form whose code
file was never written writes it, rather than reporting a file the user never
chose not to have.

### Offline, checked rather than assumed

The claim that this works with no connection is now a test. Nothing under
`src/`, `media/`, `templates/`, `snippets/` or `docs/` may name a remote URL;
both webviews must keep `default-src 'none'` and be confined to `media/`; the
helper CLI compiled on first activation must stay standard-library-only, so
building it is never a module download; the setup guides must stay packaged;
and the WebAssembly loader page must reference nothing it is not given. A
second test does the same for the manifest - every menu, keybinding,
walkthrough step and welcome button must name a command that exists and is
registered, and the README must list exactly the snippets and commands that
are really there. Those strings are checked by nothing at runtime: a menu
entry for a command that does not exist simply does nothing when clicked.

## 0.10.2

A test fix, and the release the previous tag did not produce.

The tests for the toolchain search passed on the machine they were written on
and failed on Windows CI: they cleared the Android environment variables and
the home directory, but not the two fixed locations the search also covers -
the drive root and `Program Files (x86)`. A runner with an Android SDK
installed in one of those found it instead of the tree the test had built,
which is exactly the kind of machine-dependent result the tests exist to rule
out. The sandbox now points both at itself, and the one test that cannot
control what is on the machine - "nothing to find" - asserts on where the
search looked rather than on it failing.

No change to the extension itself.

## 0.10.1

The listing, which 0.10.0 left half-written. The README had been rewritten for
the Marketplace page and lost the command list on the way out - the one thing
a reader cannot work out from prose, since there are nineteen commands and no
way to guess which exist.

It now carries a table of every command with a line each, a short section of
the things the UI does not announce (Escape selects the form; renaming a
control renames its handlers too; the designer keeps its own undo history
because it writes the file directly rather than through the editor's
document), and three screenshots: the canvas with a control selected and its
properties and events beside it, the toolbox, and the theme editor.

No change to the extension itself.

## 0.10.0

### Building the project, from the editor

The designer could write a GoForms app but not produce one. Running it meant
leaving for a terminal, and the two targets that are not the desktop meant
knowing the incantations: which environment variables `GOOS=js` needs, that a
`.wasm` will not load over `file://`, that Android is the fyne CLI plus an NDK
and an app id.

**`GoForms: Build...`** now asks for a target and builds it:

| Target | What runs | Output |
| --- | --- | --- |
| Desktop | `go build` | `build/desktop/` |
| WebAssembly | `go build` with `GOOS=js GOARCH=wasm`, plus `wasm_exec.js` from the Go installation and the loader page | `build/wasm/` |
| Android | `fyne package --os android/arm64` | `build/android/*.apk` |

Each is a command of its own as well, and `GoForms: Run on Desktop` sits on
the designer's toolbar beside the build button. Every step is a plain process
in a terminal panel - the same commands the generated project's
`.vscode/tasks.json` runs - so a failure is the compiler's own message with a
clickable `file:line`, and nothing happens that cannot be repeated by hand.

**`GoForms: Serve WebAssembly Build in Browser`** puts the build on a local
port and opens it. A browser refuses a `.wasm` over `file://`, so a build you
cannot serve is a build you cannot run; the server binds the loopback
interface only, sends `application/wasm` (without which
`instantiateStreaming` rejects the file), and sends no-cache, so a rebuild
shows up on reload.

**Android** needs two things Go does not bring: the fyne CLI and the NDK.
Neither is downloaded for you - an editor installing a toolchain is not
something to be trusted with - but both are looked for everywhere they are
normally put, and when one is missing the message says where it looked and
offers the guide that says where to put it. The guides ship inside the
extension, in English and Russian, because "the NDK is missing" is not a
moment to need a working search engine.

- **`GoForms: Open Setup Guide`**, **`GoForms: Set Android NDK Path...`**,
  **`GoForms: Set fyne CLI Path...`**, **`GoForms: Install APK on Connected
  Device (adb)`**.
- `goforms.android.target` picks the architecture (arm64 by default; `android`
  builds all four into one APK).
- `goforms.build.offline` runs builds with `GOPROXY=off`, so a module missing
  from the module cache fails immediately by name instead of waiting on a
  download. No build needs the network otherwise.

### Project templates for the browser and for Android

`Create New Project` has two more templates - **web** and **android** - whose
`README` and starting form are written for a target that is a page or a phone
rather than a window. Every template now also carries `.vscode/tasks.json`
with the four build tasks, and a `.gitignore` for `build/`, so a project does
not have its own build output offered for commit the first time it is built.

### Fixes

- A designer edit no longer leaves the file unformatted. `apply` spliced text
  and wrote it as-is, so every control dropped on the canvas moved
  `-designer.go` further out of gofmt form (struct field alignment), and the
  next `gofmt` run showed a whole-file diff. The file is formatted after the
  batch, and left untouched if the result would not parse.
- An Android SDK installed somewhere other than the default is found. The NDK
  and adb were looked for under `ANDROID_HOME`, `%LOCALAPPDATA%\Android\Sdk`
  and `~/Android/Sdk` only - but Android Studio asks where to put the SDK, and
  `C:\Android\Sdk` is a common answer, which left both tools reported missing
  on a machine that had them. `C:\Android\Sdk`, `/opt/android-sdk`,
  `/usr/lib/android-sdk` and the old `Program Files (x86)\Android\android-sdk`
  are searched too.

## 0.9.0

### A theme editor

The framework has had themes since the start, but nothing in the designer knew
about them, so choosing a look meant knowing `goforms.SetTheme` exists,
finding the `Theme` struct, writing the literal by hand, and running the app
to see it.

**`GoForms: Edit Theme`** opens a project's `<name>-styles.go` as a visual
editor: every colour with a picker and a hex box, the metrics as numbers, and
a live preview beside them. The preview is the point - a theme is eleven
colours whose names say what they are called rather than what they do, and the
only way to know whether `Border` reads against `Background` is to see them
together.

Set and unset are different states, and both are reachable. A field left out
keeps Fyne's default, so every row has a clear button, and an unset field is
still drawn in the preview as the default it falls through to - the preview
shows what the theme will look like, not only what it sets.

It follows the form designer's rules. The Go file is the source of truth,
fields are spliced rather than the literal regenerated, and a field holding an
expression - a named constant, a call - is shown read-only rather than
flattened into a hex literal.

### A theme when a project is created

`Create New Project` now asks how the project should look: the default, a
light or dark scheme to start from, or an empty theme. Anything but the
default writes `<project>-styles.go` beside `main.go` and adds the `SetTheme`
call before any form is created. A project that chose the default gets no call
rather than a commented-out one.

## 0.8.1

### The form resizes from its edges

One 14px corner dot meant every resize was diagonal, and it was a small target
to find. The form now has the grips a window has: the right edge for width, the
bottom edge for height, the corner for both. The edges run the full length of
the form, so there is always something to grab, and an edge grip ignores
movement on the axis it does not own - a hand that drifts while dragging the
right edge cannot also change the height.

### Getting back out of a control's properties

Selecting a control and then wanting the form back required clicking a piece
of canvas background - and a form covered edge to edge by a docked control has
none, which left a control's properties as the only thing the panel would ever
show again.

Four ways back now, so one of them always applies:

- click the form's background,
- click its title bar,
- click the area beside the form,
- press <kbd>Escape</kbd> - which needs nowhere to click at all. Pressing it
  while typing in a property field is left to the field.

Starting a resize also selects the form, since that is what you are resizing.

## 0.8.0

### New projects use the published framework

GoForms is now a real module: `github.com/Go-Forms/GoForms`. Scaffolding used
to write `replace goforms => <a path on this machine>` into every new project,
because there was no path `go build` could resolve. That made every generated
project unclonable - it built only on the machine that created it.

`Create New Project` now asks where the framework should come from and
defaults to the published module, so the generated `go.mod` is a plain
`require` and the project is self-contained. Building against a local checkout
is still offered, for working on the framework itself, and is the option that
adds a `replace`.

Generated designer files and handler stubs import the new path. A project
still on the old `goforms` path is recognized as importing the package, so a
stub added to one uses the import already there instead of adding a second,
conflicting one.

### The form's own properties

Selecting nothing on the canvas showed "Select a control" and nothing else, so
the form's title and size were editable only by dragging a 14px handle in the
canvas's bottom-right corner - which, on a form larger than the visible canvas,
sits past the scroll. There was no way at all to make a too-big form smaller.

The properties panel now shows the Form when nothing is selected, with Title,
Width and Height, the way WinForms shows the form's properties when you click
its background. The handle still works.

## 0.7.2

Marketplace metadata. The manifest carried none of what a gallery page is
built from, so the listing would have been an unnamed tile with no icon, no
source link and nothing to find it by:

- an icon (`media/icon.png`),
- `repository`, `homepage`, `bugs` and `qna` links,
- `license`, `keywords` and a gallery banner.

The release workflow now checks the token against the publisher before it
tries to publish. A missing publisher and an expired token failed at
different points with errors that named neither; both now produce one message
saying which it is. The GitHub release is created last, so a failed publish
cannot leave a release advertising a version that never shipped.

## 0.7.1

### Finding Go on Linux and macOS

A GUI editor does not run a login shell, so it inherits the desktop session's
`PATH` rather than the one `.bashrc` or `.zshrc` builds. The official Go
tarball tells you to add `/usr/local/go/bin` in exactly those files, and asdf,
mise and gvm all work the same way - so `go` working in a terminal said
nothing about whether the extension could see it, and when it could not the
only symptom was "Go was not found on PATH".

The search now covers `goforms.goPath`, `go.goroot`, `GOROOT`, `PATH` and the
usual install locations on each platform, verifying each candidate by running
`go version` rather than trusting the file to be there. When it still fails,
the message lists every place it looked and names the setting to fix it.

- New setting `goforms.goPath` for a toolchain in an unusual place.
- New command **`GoForms: Check Setup`**: which `go` was found, where it
  looked, whether the helper CLI builds and answers, and the framework path.
- The build runs with `GO111MODULE=on`, an empty `GOFLAGS` and a writable
  `GOCACHE`, so an environment configured for vendored or GOPATH-mode builds
  cannot break it, and the helper is chmod +x'd after it is written.

### Line endings

`.gitattributes` pins the working tree to LF. The helper writes LF and gofmt
normalises whole files to it, so a CRLF checkout turned every designer edit
into a mixed-ending file and a whole-file diff.

## 0.7.0

### Generated handler stubs name their package

Wiring an event produced `func (mf *MainForm) btn_Click(sender any, e MouseEventArgs)`.
`MouseEventArgs` names nothing on its own, so the package stopped compiling
until the qualifier was typed in by hand. Stubs are now written as
`e goforms.MouseEventArgs`, and:

- a paired file that does not import `goforms` yet gains the import in the
  same write, joining an existing import block if there is one;
- a file importing it under an alias gets stubs written with that alias,
  rather than a second import of the same path;
- a ToolStrip button's parameterless `func()` callback is unaffected.

### Designer files are tidied after every edit

A long session left the file full of statements that no longer said anything:
a setter written once per drag, an event re-wired into a stack of `Handle`
calls, a control added to two containers. None of it showed in the designer,
which reports only the last value of each, so it accumulated unnoticed.

Every `apply` now finishes with a cleanup pass that removes:

- setter calls a later call already overrides,
- all but the last wiring of an event,
- repeated adds of one control,
- duplicate struct field declarations,
- lines that are nothing but a commented-out generated statement.

Item-adding calls (`AddTab`, `AddButton`, `AddNode`), indexed setters
(`SetColumnStyle(0, ...)`) and anything the catalogue does not model are left
untouched, and a cleanup that would not leave the file parseable is abandoned
rather than written.

Re-wiring an event now rewrites the `Handle` line in place. `Event.Handle` is
multicast, so appending a second call left both handlers running instead of
replacing the first.

New command **`GoForms: Tidy Designer File`** (and `goformsdesigner tidy`)
runs the same pass on demand, for files edited outside the designer.

## 0.6.0

First public release.
