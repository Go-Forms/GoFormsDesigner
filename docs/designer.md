# GoForms Designer

[Русский](designer.ru.md) · [Control reference](#api) · [Shortcuts](#shortcuts) · [Offline use](#offline-use) · [Troubleshooting](#troubleshooting)

Draw a window, double-click a control and write its event handler in Go. The designer reads your Go source when you open the form and saves the layout after each change.

**Find an answer**. Start with [your first form](#your-first-form) or select a control and press **Alt+F1** to jump to its properties, events and example. Search the entire manual with **Ctrl+F**, including familiar WinForms names.

## Your first form

1. Install Go 1.23 or later. Desktop builds need a C compiler and the Fyne prerequisites for your system. On Windows check `go version` and `gcc --version` in the VS Code terminal. You can try the browser target without GCC.
2. Open the Command Palette with **Ctrl+Shift+P**, enter **GoForms** and choose **Quick Start**. Pick a parent folder and enter a project name such as `MyApp`. The designer creates the folder and opens the new form. Russian is the default. To work in English from the start, run **GoForms → Language / Язык** before creating the project.
3. Choose **Add a text box and a button** below the blank form. The controls are named `textBox1` and `button1`. Select the button. In **Properties** set **Text** to “Say hello” and press **Enter**. Keep the original **Name** for now.
4. Double-click the button. Add this line inside the generated `button1_Click` method.

```go
mf.textBox1.SetText("Hello!")
```

5. Save the code with **Ctrl+S**. Press **Shift+F7** and choose **Run**. Go downloads missing modules on the first build.
6. Click **Say hello** in the running app. The text box should display “Hello!”. Close the window or press **Ctrl+C** in the GoForms terminal.

**Try Enter**. Click the form background. In Properties set `AcceptButton` to `button1`. Run again, focus the text box and press **Enter** to trigger the same `Click` handler. For a working application with two forms, pick **Create New Project… → Example project**.

![The sample project with the greeting button selected in Properties](../images/designer-en.jpg)

## Workspace

- **Left**. Use **Alt+1**, type “button” and press **Enter**. You can also search by a Russian name. Drag an item from the Toolbox to place it at an exact position. Star frequently used items to keep them in the workspace favorites.
- **Center**. Drag a handle to resize the selection. Guides appear when edges line up. Hold **Alt** while dragging to bypass snapping. Nonvisual components such as [Timer](#timer) and [BindingSource](#bindingsource) appear in the tray below the form.
- **Right**. Choose an object, switch between **Properties** and **Events**, then search by name. Read the description and Go expression below the list. Use the outline to reach nested or overlapping controls.
- **Top**. Run, build, open code, undo an edit, adjust zoom or set the tab order. In a narrow window hide a pane or press **Alt+0** to give the form all the space. Press it again to restore the panes. Drag a divider to resize a pane.
- **Bottom**. Check the save status, name, bounds and zoom. Zoom affects only the view. **Lock** protects against accidental moves and resizes.

Click **EN** on the toolbar to switch to English or **RU** for Russian. You can also choose **GoForms → Language / Язык** or set `"goforms.language": "en"`. VS Code uses its own display language for Command Palette titles. Switching languages preserves your existing application text.

## Form and code

| Task | Where to look |
| --- | --- |
| Change the title, size or Enter and Escape actions | Select [Form](#form) in the outline or click its background |
| Edit a button caption | The **Text** property controls the label displayed at runtime |
| Refer to the button as `mf.btnSave` | Press **F2**, set **Name** to `btnSave`. Use a valid Go identifier |
| Inspect how the button was created | Choose **Open as Text** on `Forms/MainForm/MainForm-designer.go` |
| Add behavior | Press **F7** to open `Forms/MainForm/MainForm.go` |
| Change the first window | Choose **Set as Startup Form** for the target form and check `main.go` |
| Add another window | Choose **New Form…**. See the Example project for a dialog |

Renaming a control updates the field, recognized references and conventional handler names across the form's source files. Save open code files before editing the form. Undo stops if it would overwrite a manual change. Review the files, save your preferred version and reopen the form. Each open form keeps up to 100 designer history entries.

## Event handlers

Double-click a [Button](#button) to open `Click`. Double-click the form to open `Load`. For another event press **Alt+3**. For example, find `TextChanged` on a [TextBox](#textbox). Double-click the event row or enter a method name and press **Enter**. The designer registers the method in `initializeComponent` and opens it in your code. The × beside the entry disconnects the event and keeps the method.

Here is the complete handler from the first example. `mf` is the receiver name and `textBox1` is the form field. Check the receiver in the method declaration and the field in Properties. The designer has already declared and registered this method.

```go
func (mf *MainForm) button1_Click(sender any, e goforms.MouseEventArgs) {
	mf.textBox1.SetText("Hello!")
}
```

For a confirmation dialog use `ShowDialogAsync` and handle the result inside the callback. In the Example project find `NewAboutForm` in `MainForm.go` and `CloseWithResult` in `AboutForm.go`. Keep the UI thread free while the dialog is open.

**Application shortcuts**. In the form properties, assign the Enter and Escape buttons. Their `Click` handlers define the actions. Enable `KeyPreview` and handle `PreviewKeyDown` or `PreviewKeyPress` to inspect input before the focused control. Set `e.Handled = true` to consume the keystroke. These settings require GoForms v0.5.0 or later.

## Layout

| Goal | What to set |
| --- | --- |
| Stretch a field horizontally | Anchor its left, top and right edges |
| Keep a button in the lower right | Anchor the right and bottom edges only |
| Fill the remaining space with a grid | Set Dock to `Fill`. The control order affects docking |
| Make a row of buttons the same width | **Ctrl+click** to select them. Pick the reference button last and apply the matching size command |
| Wrap controls as the window shrinks | Place them in a [FlowLayoutPanel](#flowlayoutpanel) |
| Use rows and columns | Add a [TableLayoutPanel](#tablelayoutpanel). Right-click a cell for row and column commands |

Drag a container by its move handle. Dragging its interior selects children with a rectangle. A dashed or dotted border can mean that docking or the container determines the position. Move between cells in a table or change the item order in a flow.

Enable **Tab order**, click controls in the desired sequence and turn the mode off. Run the application to test **Tab** and **Shift+Tab**. Hidden controls remain visible in the designer so that you can select them.

## Grid and CSV

Create a **Contest participants** project. Filter by part of a team name. Select a record, edit the score and press **Enter** in a details field. Scores are integers from 0 to 100. Press **Esc** to discard the edit. Choose **Save CSV…**, reopen the file and verify the result.

- The export includes all rows, even those hidden by search. Saving the details changes the in-memory list. Save the CSV before closing. A new launch starts from the sample data.
- In `Forms/MainForm`, look in `model.go` for validation, searching and sorting. See `files.go` for import and export. The `participants.csv` example shows the required header, UTF-8 encoding and semicolon separators.
- In the form code `rows` contains every entry and `view` contains the search result. [BindingSource](#bindingsource) connects `view` to [DataGridView](#datagridview). After an update `ResetBindingsAt` applies the changes and selects a row in one call.
- A column caption and a data field serve different purposes. The “Points” column maps to the `Score` field. Update the source record and refresh the binding. Use `AddRows` to populate a large unbound grid in batches.

## Themes

Choose **New Theme…** or open a `-styles.go` file with **Edit Theme**. Preview both light and dark modes and run the application. The Fyne theme controls the appearance of standard widgets. Check the actual text, background and focus colors at runtime.

## Shortcuts

These commands apply inside the designer. Standard editing keys act on text while a field has focus.

| Keys | Action |
| --- | --- |
| **Alt+1**, type, **Enter** | Find and add a control |
| **Alt+2** / **Alt+3** | Search properties or events |
| **Alt+0** / **Alt+F1** | Focus the canvas or open the selected control's reference |
| **F2** / **F7** / **Shift+F7** | Rename, open code, return from code to the form |
| **Arrows** / **Ctrl+arrows** | Move by 1 or 8 units |
| **Shift+arrows** | Resize. Add **Ctrl** for a step of 8 |
| **Ctrl+click** / **Ctrl+A** | Extend selection or select all siblings |
| **Ctrl+D** | Duplicate the selection |
| **Ctrl+C**, **Ctrl+X**, **Ctrl+V** | Copy, cut, paste. Assign event handlers again after pasting into a different form |
| **Delete** / **Esc** | Remove the selection or select the parent container |
| **Ctrl+Z** / **Ctrl+Y** | Undo or redo a layout edit |
| **Ctrl+mouse wheel** | Zoom the canvas |
| **F5** | Debug with the Go extension and Delve |

In a Go file type `gf` and press **Ctrl+Space**. Try `gfbutton`. Use **Tab** to move between snippet fields. Verify the receiver and field names before building.

## Build and run

| Target | Command | Result |
| --- | --- | --- |
| Windows, Linux, macOS | **Run on Desktop** | Executable in `build/desktop` |
| Browser | **Run in Browser** | [WebAssembly](setup-wasm.md) in `build/wasm` and a local server. End it with **Stop the WebAssembly Server** |
| Android | **Build for Android (APK)** | APK in `build/android`. See the [fyne CLI](setup-fyne.md) and [Android NDK](setup-android.md) setup guides |

For an existing project choose **Add Debug Configuration (F5)** if it has no launch configuration. Use **Check Setup** to see available tools.

## Offline use

1. Install VS Code, the extension and Go in advance. For desktop builds prepare the C toolchain. Open a project using the library version you need.
2. While connected run **Prepare Project Dependencies**. Build once for each target you need. If you plan to debug, run **F5** once too.
3. Turn on `goforms.build.offline` in VS Code settings and rebuild. The extension sets `GOPROXY=off` for builds. Set it separately for commands you run in your own shell.
4. Create a fresh project from the desired template and verify it works with the network disconnected. This guide and the examples ship with the extension. Download the [full GoForms manual](https://github.com/Go-Forms/GoForms/releases/download/v0.5.0/GoForms-en.html) for the complete library reference.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Layout opens as source | Right-click the `-designer.go` file and choose **Open Visual Designer** |
| Go cannot be found | Run `go version` in the VS Code terminal. Check `goforms.goPath`. Restart VS Code after changing PATH |
| Missing GCC or OpenGL libraries | Install the Fyne prerequisites for your OS. To test the Go code, try a WebAssembly build |
| A module is missing offline | Connect to the network, disable `goforms.build.offline`, prepare dependencies and rebuild |
| Button appears unresponsive | Check the `Click` entry in Events and restart the app. A click inside the designer selects a control |
| New form property is missing | Check the GoForms version in `go.mod`. Older projects hide unsupported settings |
| Custom control is unavailable | Refresh the Toolbox. Check the field and the constructor in `initializeComponent`. Keep complex dynamic setup in the code |

[GoForms guide and API reference](https://go-forms.github.io/GoForms/reference.html) · [Report an issue](https://github.com/Go-Forms/GoFormsDesigner/issues)

<!-- API generated by npm run docs. Edit scripts/control-examples.cjs, media/ or tool/ to update it. -->

## API

**Control reference** · [Русский](designer.ru.md#api)

Select a control and press **Alt+F1** or the question mark in the Properties header. The reference works offline.

This reference covers the properties and events exposed by the designer. Examples use the first form of a new project. Adapt `mf` and the field name to your code.

### Window

| Type | Purpose | Event |
| --- | --- | --- |
| [Form](#form) | A main or secondary window | `Load` |

### Data

| Type | Purpose | Event |
| --- | --- | --- |
| [BindingSource](#bindingsource) | Connect a list to data | `PositionChanged` |
| [DataGridView](#datagridview) | Displays records in columns | `CellClick` |
| [ListView](#listview) | Shows a list in columns | `SelectedIndexChanged` |
| [TreeView](#treeview) | Shows a hierarchy | `NodeSelected` |

### Common Controls

| Type | Purpose | Event |
| --- | --- | --- |
| [Button](#button) | Runs an action when clicked | `Click` |
| [CheckBox](#checkbox) | Offer an independent yes/no choice | `CheckedChanged` |
| [CheckedListBox](#checkedlistbox) | Shows multiple choices with check boxes | `ItemCheck` |
| [ColorPickerButton](#colorpickerbutton) | Opens a palette when clicked | `ColorChanged` |
| [ComboBox](#combobox) | Choose one value from a drop-down | `SelectedIndexChanged` |
| [DateTimePicker](#datetimepicker) | Picks a date | `ValueChanged` |
| [DomainUpDown](#domainupdown) | Step through text choices with arrows | `SelectedItemChanged` |
| [Label](#label) | Displays a caption or result | `Click` |
| [LinkLabel](#linklabel) | Displays a link | `LinkClicked` |
| [ListBox](#listbox) | A single-selection list | `SelectedIndexChanged` |
| [MaskedTextBox](#maskedtextbox) | Guides input with a mask | `TextChanged` |
| [MonthCalendar](#monthcalendar) | Displays a month at a time | `DateChanged` |
| [NumericUpDown](#numericupdown) | Numeric input with a step | `ValueChanged` |
| [PictureBox](#picturebox) | Choose the image in Properties to embed it in the application | `Click` |
| [ProgressBar](#progressbar) | Shows progress | `Click` |
| [RadioButton](#radiobutton) | Select one of several alternatives | `CheckedChanged` |
| [RichTextBox](#richtextbox) | Displays formatted text | `Click` |
| [ScrollBar](#scrollbar) | A scrollbar with a numeric position | `ValueChanged` |
| [TextBox](#textbox) | An input field | `TextChanged` |
| [TrackBar](#trackbar) | Selects a number with a slider | `ValueChanged` |

### Components

| Type | Purpose | Event |
| --- | --- | --- |
| [ColorDialog](#colordialog) | Opens a palette | — |
| [FolderBrowserDialog](#folderbrowserdialog) | Choose a folder | — |
| [OpenFileDialog](#openfiledialog) | Asks for a file | — |
| [SaveFileDialog](#savefiledialog) | Suggests an output name | — |
| [Timer](#timer) | Raises Tick at a millisecond interval | `Tick` |
| [ToolTip](#tooltip) | Hover text | — |

### Menus & Toolbars

| Type | Purpose | Event |
| --- | --- | --- |
| [ContextMenu](#contextmenu) | Edit the menu items, then assign the menu to a control through contextMenu | — |
| [MenuStrip](#menustrip) | The window menu bar | — |
| [StatusStrip](#statusstrip) | A status bar | `Click` |
| [ToolStrip](#toolstrip) | A command bar | `Click` |

### Containers

| Type | Purpose | Event |
| --- | --- | --- |
| [FlowLayoutPanel](#flowlayoutpanel) | Arranges child controls in order | `Click` |
| [GroupBox](#groupbox) | Groups related controls under a caption | `Click` |
| [Panel](#panel) | An untitled container | `Click` |
| [ScrollBox](#scrollbox) | A scrollable area | `Click` |
| [SplitContainer](#splitcontainer) | Divides an area into two panes | `Click` |
| [Splitter](#splitter) | Adjusts the proportions of two areas | `Click` |
| [TabControl](#tabcontrol) | Organizes controls in tabs | `SelectedIndexChanged` |
| [TableLayoutPanel](#tablelayoutpanel) | Arranges controls in cells | `Click` |
| [ViewContainer](#viewcontainer) | Hosts multiple pages in one area | `SelectedIndexChanged` |

## BindingSource

[Control reference](#api) · [Русский](designer.ru.md#bindingsource)

Connect a list to data. Call ResetBindings after changing the underlying slice.

**Toolbox** → Data → BindingSource. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.bindingSource1`.

```go
items := []string{"Go", "SQL"}
mf.bindingSource1.SetDataSource(&items)
mf.bindingSource1.MoveFirst()
```

Construct in code with `goforms.NewBindingSource`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

### Events

Double-click to open `PositionChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) bindingSource1_PositionChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.bindingSource1.PositionChanged.Handle(mf.bindingSource1_PositionChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `PositionChanged` | `goforms.EventArgs` | The current record changed - a row was selected, or MoveNext was called. |
| `ListChanged` | `goforms.EventArgs` | The records were replaced, or ResetBindings was called. |
| `ItemChanged` | `goforms.BindingItemEventArgs` | A field was updated. Check e.Row and e.Member to identify it. |
| `DataError` | `goforms.BindingErrorEventArgs` | A binding could not write a value. Check e.Value and e.Err. |

## Button

[Control reference](#api) · [Русский](designer.ru.md#button)

Runs an action when clicked. The caption and the Go field name can change independently.

**Toolbox** → Common Controls → Button. Initial size 90 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.button1`.

```go
mf.button1.SetText("Save")
```

Construct in code with `goforms.NewButton`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) button1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.button1.Click.Handle(mf.button1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## CheckBox

[Control reference](#api) · [Русский](designer.ru.md#checkbox)

Offer an independent yes/no choice. Read Checked() in CheckedChanged.

**Toolbox** → Common Controls → CheckBox. Initial size 160 × 24.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.checkBox1`.

```go
mf.checkBox1.SetChecked(true)
if mf.checkBox1.Checked() {
	mf.SetText(mf.checkBox1.Text())
}
```

Construct in code with `goforms.NewCheckBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Checked`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `checked` | `SetChecked` | Whether the box starts checked. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `CheckedChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) checkBox1_CheckedChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.checkBox1.CheckedChanged.Handle(mf.checkBox1_CheckedChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `CheckedChanged` | `goforms.EventArgs` | The box was checked or unchecked. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## CheckedListBox

[Control reference](#api) · [Русский](designer.ru.md#checkedlistbox)

Shows multiple choices with check boxes. Use CheckedItems() to get the marked rows.

**Toolbox** → Common Controls → CheckedListBox. Initial size 180 × 140.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.checkedListBox1`.

```go
mf.checkedListBox1.SetItems([]string{"Go", "SQL"})
mf.checkedListBox1.SetChecked("Go", true)
```

Construct in code with `goforms.NewCheckedListBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `ItemCheck`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) checkedListBox1_ItemCheck(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.checkedListBox1.ItemCheck.Handle(mf.checkedListBox1_ItemCheck)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `ItemCheck` | `goforms.EventArgs` | An item's check box was ticked or cleared. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ColorDialog

[Control reference](#api) · [Русский](designer.ru.md#colordialog)

Opens a palette. Use the chosen color inside the callback.

**Toolbox** → Components → ColorDialog. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.colorDialog1`.

```go
mf.colorDialog1.Show(mf.Form, func(c goforms.Color) {
	mf.SetBackColor(c)
})
```

Construct in code with `goforms.NewColorDialog`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

| Property | Go | Effect |
| --- | --- | --- |
| `message` | `Message` | The text shown above the colors. |
| `title` | `Title` | The caption of the dialog's window. |

## ColorPickerButton

[Control reference](#api) · [Русский](designer.ru.md#colorpickerbutton)

Opens a palette when clicked. Handle ColorChanged to react to the selection.

**Toolbox** → Common Controls → ColorPickerButton. Initial size 110 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.colorPickerButton1`.

```go
mf.colorPickerButton1.SetDialogTitle("Background color")
```

Construct in code with `goforms.NewColorPickerButton`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dialogTitle` | `SetDialogTitle` | The caption of the color dialog the button opens. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `ColorChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) colorPickerButton1_ColorChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.colorPickerButton1.ColorChanged.Handle(mf.colorPickerButton1_ColorChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `ColorChanged` | `goforms.EventArgs` | A color was picked. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ComboBox

[Control reference](#api) · [Русский](designer.ru.md#combobox)

Choose one value from a drop-down. Supply the items before selecting the initial value.

**Toolbox** → Common Controls → ComboBox. Initial size 150 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.comboBox1`.

```go
mf.comboBox1.SetItems([]string{"CSV", "JSON"})
mf.comboBox1.SetSelectedIndex(0)
```

Construct in code with `goforms.NewComboBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dataSource` | `SetDataSource` | The BindingSource whose records this shows: a row, or an item, per record. Add one from the toolbox's Data group and give it its records in code with SetDataSource. |
| `displayMember` | `SetDisplayMember` | The field of each record the list shows. Empty shows the record printed. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `placeholder` | `SetPlaceholder` | The hint shown in the box while it is empty. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `SelectedIndexChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) comboBox1_SelectedIndexChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.comboBox1.SelectedIndexChanged.Handle(mf.comboBox1_SelectedIndexChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `SelectedIndexChanged` | `goforms.EventArgs` | A different item was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ContextMenu

[Control reference](#api) · [Русский](designer.ru.md#contextmenu)

Edit the menu items, then assign the menu to a control through contextMenu. This example also needs button1.

**Toolbox** → Menus & Toolbars → ContextMenu. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.contextMenu1`.

```go
mf.button1.SetContextMenu(mf.contextMenu1)
```

Construct in code with `goforms.NewContextMenu`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

Collection · Items

## DataGridView

[Control reference](#api) · [Русский](designer.ru.md#datagridview)

Displays records in columns. Create two columns for this example. When bound to a BindingSource, edit the underlying records.

**Toolbox** → Data → DataGridView. Initial size 400 × 200.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.dataGridView1`.

```go
mf.dataGridView1.SetReadOnly(true)
mf.dataGridView1.AddRow("Go", "95")
mf.dataGridView1.SelectCell(0, 0)
```

Construct in code with `goforms.NewDataGridView`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `allowUserToAddRows` | `SetAllowUserToAddRows` | Whether an empty row for a new record sits below the others. Typing into it adds a row - on a bound grid, a record, which needs the BindingSource given its slice by pointer: SetDataSource(&list). |
| `allowUserToDeleteRows` | `SetAllowUserToDeleteRows` | Whether the Delete key removes the selected row (the record, on a bound grid). UserDeletingRow can keep it. |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `columnsMode` | `SetAutoSizeColumnsMode` | How the columns share the grid's width: a fixed width each, the width of their content, or filling the grid. `SizeFixed`, `SizeToContent`, `SizeFill` |
| `rowsMode` | `SetAutoSizeRowsMode` | Whether rows keep the row height or grow to fit their content. `SizeFixed`, `SizeToContent` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dataSource` | `SetDataSource` | The BindingSource whose records this shows: a row, or an item, per record. Add one from the toolbox's Data group and give it its records in code with SetDataSource. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `frozenColumns` | `SetFrozenColumns` | How many columns on the left stay in place when the grid scrolls sideways. |
| `frozenRows` | `SetFrozenRows` | How many rows at the top stay in place when the grid scrolls down. |
| `gridLines` | `SetGridLines` | Whether lines are drawn between the cells. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `readOnly` | `SetReadOnly` | Whether the user can edit the cells. |
| `rowHeight` | `SetRowHeight` | The height of each row, in pixels. |
| `scrollBars` | `SetScrollBars` | Which scroll bars the grid shows when its content does not fit. `ScrollBarsNone`, `ScrollBarsHorizontal`, `ScrollBarsVertical`, `ScrollBarsBoth` |
| `showHeader` | `SetShowHeader` | Whether the column headers are shown. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `CellClick`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) dataGridView1_CellClick(sender any, e goforms.GridCellEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.dataGridView1.CellClick.Handle(mf.dataGridView1_CellClick)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `CellClick` | `goforms.GridCellEventArgs` | A cell was clicked. |
| `SelectionChanged` | `goforms.GridCellEventArgs` | The selected cell changed. |
| `CellValueChanged` | `goforms.GridCellValueEventArgs` | The user changed a cell's value. |
| `CellButtonClick` | `goforms.GridCellEventArgs` | A button in a button column was clicked. |
| `RowsChanged` | `goforms.EventArgs` | Rows were added or removed. |
| `UserAddedRow` | `goforms.GridRowEventArgs` | The user typed into the row for new records, which made it a row. |
| `UserDeletingRow` | `*goforms.GridRowCancelEventArgs` | The user pressed Delete on a row. Set e.Cancel to keep it. |
| `UserDeletedRow` | `goforms.GridRowEventArgs` | The user deleted a row. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## DateTimePicker

[Control reference](#api) · [Русский](designer.ru.md#datetimepicker)

Picks a date. Value() returns a time.Time. This example imports the standard time package.

**Toolbox** → Common Controls → DateTimePicker. Initial size 150 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.dateTimePicker1`.

```go
mf.dateTimePicker1.SetValue(time.Now())
mf.SetText(mf.dateTimePicker1.Value().Format("02.01.2006"))
```

Construct in code with `goforms.NewDateTimePicker`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `ValueChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) dateTimePicker1_ValueChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.dateTimePicker1.ValueChanged.Handle(mf.dateTimePicker1_ValueChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `ValueChanged` | `goforms.EventArgs` | The value changed. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## DomainUpDown

[Control reference](#api) · [Русский](designer.ru.md#domainupdown)

Step through text choices with arrows. Set an index after filling the list.

**Toolbox** → Common Controls → DomainUpDown. Initial size 160 × 48.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.domainUpDown1`.

```go
mf.domainUpDown1.SetItems([]string{"A", "B", "C"})
mf.domainUpDown1.SetSelectedIndex(1)
```

Construct in code with `goforms.NewDomainUpDown`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `SelectedItemChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) domainUpDown1_SelectedItemChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.domainUpDown1.SelectedItemChanged.Handle(mf.domainUpDown1_SelectedItemChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `SelectedItemChanged` | `goforms.EventArgs` | A different item was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## FlowLayoutPanel

[Control reference](#api) · [Русский](designer.ru.md#flowlayoutpanel)

Arranges child controls in order. Enable wrapping for resizable windows.

**Toolbox** → Containers → FlowLayoutPanel. Initial size 250 × 200.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.flowLayoutPanel1`.

```go
mf.flowLayoutPanel1.SetSpacing(8)
mf.flowLayoutPanel1.SetWrapContents(true)
```

Construct in code with `goforms.NewFlowLayoutPanel`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `flowDirection` | `SetFlowDirection` | The direction the children are placed in, one after another. `FlowLeftToRight`, `FlowTopDown`, `FlowRightToLeft`, `FlowBottomUp` |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `spacing` | `SetSpacing` | The gap between neighbouring children, in pixels. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |
| `wrapContents` | `SetWrapContents` | Whether the children wrap onto a new line when they run out of room, or keep going. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) flowLayoutPanel1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.flowLayoutPanel1.Click.Handle(mf.flowLayoutPanel1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## FolderBrowserDialog

[Control reference](#api) · [Русский](designer.ru.md#folderbrowserdialog)

Choose a folder. Cancellation sets ok to false. Wait for the callback before using the path.

**Toolbox** → Components → FolderBrowserDialog. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.folderBrowserDialog1`.

```go
mf.folderBrowserDialog1.Show(mf.Form, func(path string, ok bool) {
	if ok {
		mf.SetText(path)
	}
})
```

Construct in code with `goforms.NewFolderBrowserDialog`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

| Property | Go | Effect |
| --- | --- | --- |
| `initialDirectory` | `InitialDirectory` | The folder the dialog opens in. |
| `title` | `Title` | The caption of the dialog's window. |

## Form

[Control reference](#api) · [Русский](designer.ru.md#form)

A main or secondary window. Click the background to change its title and client area. Use Load to populate initial data.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf`.

```go
mf.SetClientSize(720, 440)
mf.CenterOnScreen()
```

Construct in code with `goforms.NewForm`.

### Properties

Edit the title and client dimensions in Form. Their Go equivalents are `SetText` and `SetClientSize`.

| Property | Go | Effect |
| --- | --- | --- |
| `acceptButton` | `SetAcceptButton` | Button activated by Enter in a single-line text box or on the form. A focused button takes precedence. |
| `autoScroll` | `SetAutoScroll` | Whether the form scrolls when its controls do not fit in it. |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `cancelButton` | `SetCancelButton` | Button activated by Escape. Its Click handler decides whether to close the form. |
| `fixedSize` | `SetFixedSize` | Prevents the user from resizing the window. |
| `keyPreview` | `SetKeyPreview` | Let the form receive keys before the focused control. Set e.Handled in PreviewKeyDown or PreviewKeyPress to consume a key. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `centerOnScreen` | `CenterOnScreen()` | Whether the window opens in the middle of the screen. |
| `icon` | `go:embed` | The window's icon, embedded in the binary with go:embed. |

### Events

Double-click to open `Load`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) MainForm_Load(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.Load.Handle(mf.MainForm_Load)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Load` | `goforms.EventArgs` | The form is about to be shown for the first time. |
| `Shown` | `goforms.EventArgs` | The form has just been shown for the first time. |
| `Closing` | `*goforms.CancelEventArgs` | The form is about to close. Set e.Cancel to keep it open. |
| `Closed` | `goforms.EventArgs` | The form has closed. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `PreviewKeyDown` | `*goforms.KeyEventArgs` | With KeyPreview on, inspect e.KeyCode and set e.Handled to prevent further processing. |
| `PreviewKeyPress` | `*goforms.KeyPressEventArgs` | With KeyPreview on, inspect e.KeyChar and set e.Handled to reject a character. Validate pasted text separately. |

## GroupBox

[Control reference](#api) · [Русский](designer.ru.md#groupbox)

Groups related controls under a caption. Drag child controls inside the border.

**Toolbox** → Containers → GroupBox. Initial size 200 × 150.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.groupBox1`.

```go
mf.groupBox1.SetText("Contacts")
```

Construct in code with `goforms.NewGroupBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) groupBox1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.groupBox1.Click.Handle(mf.groupBox1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## Label

[Control reference](#api) · [Русский](designer.ru.md#label)

Displays a caption or result. Update its text after a calculation or validation.

**Toolbox** → Common Controls → Label. Initial size 120 × 24.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.label1`.

```go
mf.label1.SetText("Ready")
```

Construct in code with `goforms.NewLabel`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Text`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) label1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.label1.Click.Handle(mf.label1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## LinkLabel

[Control reference](#api) · [Русский](designer.ru.md#linklabel)

Displays a link. Set its URL in code or handle LinkClicked for an in-app action.

**Toolbox** → Common Controls → LinkLabel. Initial size 100 × 24.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.linkLabel1`.

```go
mf.linkLabel1.SetURL("https://github.com/Go-Forms/GoForms")
```

Construct in code with `goforms.NewLinkLabel`, `goforms.NewLinkLabelWithURL`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Text`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `LinkClicked`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) linkLabel1_LinkClicked(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.linkLabel1.LinkClicked.Handle(mf.linkLabel1_LinkClicked)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `LinkClicked` | `goforms.EventArgs` | The link was clicked. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ListBox

[Control reference](#api) · [Русский](designer.ru.md#listbox)

A single-selection list. Check for SelectedIndex() == -1 before accessing a row.

**Toolbox** → Common Controls → ListBox. Initial size 150 × 120.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.listBox1`.

```go
mf.listBox1.SetItems([]string{"Go", "SQL"})
mf.listBox1.SetSelectedIndex(0)
```

Construct in code with `goforms.NewListBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dataSource` | `SetDataSource` | The BindingSource whose records this shows: a row, or an item, per record. Add one from the toolbox's Data group and give it its records in code with SetDataSource. |
| `displayMember` | `SetDisplayMember` | The field of each record the list shows. Empty shows the record printed. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `SelectedIndexChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) listBox1_SelectedIndexChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.listBox1.SelectedIndexChanged.Handle(mf.listBox1_SelectedIndexChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `SelectedIndexChanged` | `goforms.EventArgs` | A different item was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ListView

[Control reference](#api) · [Русский](designer.ru.md#listview)

Shows a list in columns. Define two columns in Properties before adding rows.

**Toolbox** → Data → ListView. Initial size 300 × 150.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.listView1`.

```go
mf.listView1.AddRow("Go", "95")
mf.listView1.SetColumnWidth(0, 180)
```

Construct in code with `goforms.NewListView`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `SelectedIndexChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) listView1_SelectedIndexChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.listView1.SelectedIndexChanged.Handle(mf.listView1_SelectedIndexChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `SelectedIndexChanged` | `goforms.EventArgs` | A different item was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## MaskedTextBox

[Control reference](#api) · [Русский](designer.ru.md#maskedtextbox)

Guides input with a mask. Use IsMaskCompleted() to check completion. Validate the value separately.

**Toolbox** → Common Controls → MaskedTextBox. Initial size 160 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.maskedTextBox1`.

```go
if mf.maskedTextBox1.IsMaskCompleted() {
	mf.SetText(mf.maskedTextBox1.Text())
}
```

Construct in code with `goforms.NewMaskedTextBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Text`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `mask` | `SetMask` | The input mask: 0 is a required digit, 9 an optional one, L a letter, A a letter or digit; anything else is shown as is. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `placeholder` | `SetPlaceholder` | The hint shown in the box while it is empty. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `TextChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) maskedTextBox1_TextChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.maskedTextBox1.TextChanged.Handle(mf.maskedTextBox1_TextChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `TextChanged` | `goforms.EventArgs` | The text changed, by the user or from code. |
| `MaskCompleted` | `goforms.EventArgs` | Every required position of the mask has been filled in. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## MenuStrip

[Control reference](#api) · [Русский](designer.ru.md#menustrip)

The window menu bar. Add top-level menus, nested items and Click handlers in Properties. The designer attaches a new menu automatically.

**Toolbox** → Menus & Toolbars → MenuStrip. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.menuStrip1`.

```go
mf.SetMainMenu(mf.menuStrip1)
```

Construct in code with `goforms.NewMenuStrip`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

Collection · Items

## MonthCalendar

[Control reference](#api) · [Русский](designer.ru.md#monthcalendar)

Displays a month at a time. Set its date using the standard time package.

**Toolbox** → Common Controls → MonthCalendar. Initial size 260 × 271.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.monthCalendar1`.

```go
mf.monthCalendar1.SetValue(time.Now())
mf.SetText(mf.monthCalendar1.Value().Format("2006-01-02"))
```

Construct in code with `goforms.NewMonthCalendar`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `DateChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) monthCalendar1_DateChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.monthCalendar1.DateChanged.Handle(mf.monthCalendar1_DateChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `DateChanged` | `goforms.EventArgs` | A different date was picked. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## NumericUpDown

[Control reference](#api) · [Русский](designer.ru.md#numericupdown)

Numeric input with a step. Choose the permitted range before setting a value.

**Toolbox** → Common Controls → NumericUpDown. Initial size 90 × 26.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.numericUpDown1`.

```go
mf.numericUpDown1.SetMin(0)
mf.numericUpDown1.SetMax(100)
mf.numericUpDown1.SetIncrement(5)
mf.numericUpDown1.SetValue(50)
```

Construct in code with `goforms.NewNumericUpDown`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Value`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `ValueChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) numericUpDown1_ValueChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.numericUpDown1.ValueChanged.Handle(mf.numericUpDown1_ValueChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `ValueChanged` | `goforms.EventArgs` | The value changed. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## OpenFileDialog

[Control reference](#api) · [Русский](designer.ru.md#openfiledialog)

Asks for a file. Read it after confirmation and handle read failures separately from cancellation.

**Toolbox** → Components → OpenFileDialog. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.openFileDialog1`.

```go
mf.openFileDialog1.Show(mf.Form, func(path string, ok bool) {
	if ok {
		mf.SetText(path)
	}
})
```

Construct in code with `goforms.NewOpenFileDialog`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

| Property | Go | Effect |
| --- | --- | --- |
| `initialDirectory` | `InitialDirectory` | The folder the dialog opens in. |
| `title` | `Title` | The caption of the dialog's window. |

## Panel

[Control reference](#api) · [Русский](designer.ru.md#panel)

An untitled container. Its children use coordinates relative to the panel.

**Toolbox** → Containers → Panel. Initial size 200 × 150.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.panel1`.

```go
mf.panel1.SetPadding(goforms.NewPadding(8))
mf.panel1.SetDock(goforms.DockFill)
```

Construct in code with `goforms.NewPanel`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) panel1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.panel1.Click.Handle(mf.panel1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## PictureBox

[Control reference](#api) · [Русский](designer.ru.md#picturebox)

Choose the image in Properties to embed it in the application. LoadFile uses a runtime path.

**Toolbox** → Common Controls → PictureBox. Initial size 100 × 100.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.pictureBox1`.

```go
mf.pictureBox1.LoadFile("logo.png")
```

Construct in code with `goforms.NewPictureBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |
| `image` | `go:embed` | The picture shown, copied into the form's folder and embedded in the binary with go:embed, so it travels with the program. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) pictureBox1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.pictureBox1.Click.Handle(mf.pictureBox1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ProgressBar

[Control reference](#api) · [Русский](designer.ru.md#progressbar)

Shows progress. Set a value within the selected range.

**Toolbox** → Common Controls → ProgressBar. Initial size 150 × 20.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.progressBar1`.

```go
mf.progressBar1.SetRange(0, 100)
mf.progressBar1.SetValue(75)
```

Construct in code with `goforms.NewProgressBar`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) progressBar1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.progressBar1.Click.Handle(mf.progressBar1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## RadioButton

[Control reference](#api) · [Русский](designer.ru.md#radiobutton)

Select one of several alternatives. Link mutually exclusive choices with a RadioButtonGroup.

**Toolbox** → Common Controls → RadioButton. Initial size 90 × 24.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.radioButton1`.

```go
mf.radioButton1.SetChecked(true)
```

Construct in code with `goforms.NewRadioButton`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Checked`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `checked` | `SetChecked` | Whether the box starts checked. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `CheckedChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) radioButton1_CheckedChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.radioButton1.CheckedChanged.Handle(mf.radioButton1_CheckedChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `CheckedChanged` | `goforms.EventArgs` | The box was checked or unchecked. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## RichTextBox

[Control reference](#api) · [Русский](designer.ru.md#richtextbox)

Displays formatted text. Append a line and scroll to the bottom for a log.

**Toolbox** → Common Controls → RichTextBox. Initial size 300 × 150.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.richTextBox1`.

```go
mf.richTextBox1.AppendText("OK\n")
mf.richTextBox1.ScrollToBottom()
```

Construct in code with `goforms.NewRichTextBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Text`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |
| `wordWrap` | `SetWordWrap` | Whether long lines wrap at the edge of the box instead of scrolling sideways. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) richTextBox1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.richTextBox1.Click.Handle(mf.richTextBox1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## SaveFileDialog

[Control reference](#api) · [Русский](designer.ru.md#savefiledialog)

Suggests an output name. Write after confirmation and check the error from WriteAll.

**Toolbox** → Components → SaveFileDialog. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.saveFileDialog1`.

```go
mf.saveFileDialog1.DefaultFileName = "results.csv"
mf.saveFileDialog1.Show(mf.Form, func(path string, ok bool) {
	if ok {
		mf.SetText(path)
	}
})
```

Construct in code with `goforms.NewSaveFileDialog`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

| Property | Go | Effect |
| --- | --- | --- |
| `defaultFileName` | `DefaultFileName` | The file name the dialog suggests. |
| `initialDirectory` | `InitialDirectory` | The folder the dialog opens in. |
| `title` | `Title` | The caption of the dialog's window. |

## ScrollBar

[Control reference](#api) · [Русский](designer.ru.md#scrollbar)

A scrollbar with a numeric position. Use ValueChanged to synchronize the content.

**Toolbox** → Common Controls → ScrollBar. Initial size 150 × 20.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.scrollBar1`.

```go
mf.scrollBar1.SetRange(0, 100)
mf.scrollBar1.SetSmallChange(5)
mf.scrollBar1.SetValue(20)
```

Construct in code with `goforms.NewHScrollBar`, `goforms.NewVScrollBar`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `smallChange` | `SetSmallChange` | How far the value moves for one click of an arrow. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `ValueChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) scrollBar1_ValueChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.scrollBar1.ValueChanged.Handle(mf.scrollBar1_ValueChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `ValueChanged` | `goforms.EventArgs` | The value changed. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ScrollBox

[Control reference](#api) · [Русский](designer.ru.md#scrollbox)

A scrollable area. Its content size can exceed its viewport.

**Toolbox** → Containers → ScrollBox. Initial size 250 × 200.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.scrollBox1`.

```go
mf.scrollBox1.SetContentSize(800, 1200)
mf.scrollBox1.ScrollToTop()
```

Construct in code with `goforms.NewScrollBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) scrollBox1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.scrollBox1.Click.Handle(mf.scrollBox1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## SplitContainer

[Control reference](#api) · [Русский](designer.ru.md#splitcontainer)

Divides an area into two panes. Choose Panel1 or Panel2 for each child. The divider takes a ratio from 0 to 1.

**Toolbox** → Containers → SplitContainer. Initial size 400 × 250.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.splitContainer1`.

```go
mf.splitContainer1.SetSplitterDistance(0.35)
```

Construct in code with `goforms.NewSplitContainer`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

Child slots · `Panel1`, `Panel2`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `splitterDistance` | `SetSplitterDistance` | Where the splitter sits, as a fraction of the container from 0 to 1. Drag the splitter on the canvas to set it. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) splitContainer1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.splitContainer1.Click.Handle(mf.splitContainer1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## Splitter

[Control reference](#api) · [Русский](designer.ru.md#splitter)

Adjusts the proportions of two areas. Drag the divider or set its ratio in code.

**Toolbox** → Containers → Splitter. Initial size 400 × 300.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.splitter1`.

```go
mf.splitter1.SetSplitterDistance(0.5)
```

Construct in code with `goforms.NewHorizontalSplitter`, `goforms.NewVerticalSplitter`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) splitter1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.splitter1.Click.Handle(mf.splitter1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## StatusStrip

[Control reference](#api) · [Русский](designer.ru.md#statusstrip)

A status bar. Define panels in Properties or add an extra one in code.

**Toolbox** → Menus & Toolbars → StatusStrip. Initial size 400 × 24.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.statusStrip1`.

```go
mf.statusStrip1.AddPanel("Ready")
```

Construct in code with `goforms.NewStatusStrip`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

Collection · Panels · `AddPanel`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) statusStrip1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.statusStrip1.Click.Handle(mf.statusStrip1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## TabControl

[Control reference](#api) · [Русский](designer.ru.md#tabcontrol)

Organizes controls in tabs. Tab indices begin at zero.

**Toolbox** → Containers → TabControl. Initial size 400 × 300.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.tabControl1`.

```go
mf.tabControl1.AddTab("Report")
mf.tabControl1.SetSelectedIndex(0)
```

Construct in code with `goforms.NewTabControl`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

Collection · Tabs · `AddTab`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `SelectedIndexChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) tabControl1_SelectedIndexChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.tabControl1.SelectedIndexChanged.Handle(mf.tabControl1_SelectedIndexChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `SelectedIndexChanged` | `goforms.EventArgs` | A different item was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## TableLayoutPanel

[Control reference](#api) · [Русский](designer.ru.md#tablelayoutpanel)

Arranges controls in cells. Specify column, then row, starting at zero. This example needs a free first cell.

**Toolbox** → Containers → TableLayoutPanel. Initial size 300 × 200.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.tableLayoutPanel1`.

```go
mf.tableLayoutPanel1.AddControlAt(goforms.NewLabel("Name"), 0, 0)
```

Construct in code with `goforms.NewTableLayoutPanel`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) tableLayoutPanel1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.tableLayoutPanel1.Click.Handle(mf.tableLayoutPanel1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## TextBox

[Control reference](#api) · [Русский](designer.ru.md#textbox)

An input field. The placeholder disappears on typing. Read with Text() and write with SetText().

**Toolbox** → Common Controls → TextBox. Initial size 160 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.textBox1`.

```go
mf.textBox1.SetPlaceholder("Enter your name")
mf.textBox1.SetText("")
```

Construct in code with `goforms.NewTextBox`, `goforms.NewMultilineTextBox`, `goforms.NewPasswordTextBox`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Text`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `placeholder` | `SetPlaceholder` | The hint shown in the box while it is empty. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `text` | `SetText` | The text the control shows. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `TextChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) textBox1_TextChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.textBox1.TextChanged.Handle(mf.textBox1_TextChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `TextChanged` | `goforms.EventArgs` | The text changed, by the user or from code. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## Timer

[Control reference](#api) · [Русский](designer.ru.md#timer)

Raises Tick at a millisecond interval. Wire the handler before starting. Call Stop() when closing the form.

**Toolbox** → Components → Timer. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.timer1`.

```go
if !mf.timer1.Enabled() {
	mf.timer1.Start()
}
```

Construct in code with `goforms.NewTimer`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

| Property | Go | Effect |
| --- | --- | --- |
| `enabled` | `Start()` | Whether the timer is started when the form is built. The Tick handler is wired before it starts. |
| `interval` | `NewTimer` | The time between two Tick events, in milliseconds. |

### Events

Double-click to open `Tick`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) timer1_Tick(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.timer1.Tick.Handle(mf.timer1_Tick)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Tick` | `goforms.EventArgs` | The interval elapsed. Raised again every interval while the timer runs. |

## ToolStrip

[Control reference](#api) · [Русский](designer.ru.md#toolstrip)

A command bar. A toolbar button callback takes no parameters.

**Toolbox** → Menus & Toolbars → ToolStrip. Initial size 400 × 34.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.toolStrip1`.

```go
mf.toolStrip1.AddButton("Close", mf.Close)
```

Construct in code with `goforms.NewToolStrip`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

Collection · Buttons · `AddButton`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `Click`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) toolStrip1_Click(sender any, e goforms.MouseEventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.toolStrip1.Click.Handle(mf.toolStrip1_Click)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ToolTip

[Control reference](#api) · [Русский](designer.ru.md#tooltip)

Hover text. Select the target control and enter the hint. This example also needs button1.

**Toolbox** → Components → ToolTip. The component appears in the tray below the form.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.toolTip1`.

```go
mf.toolTip1.SetToolTip(mf.button1, "Save record")
```

Construct in code with `goforms.NewToolTip`.

### Properties

Name sets the Go field name. A component has no canvas coordinates.

## TrackBar

[Control reference](#api) · [Русский](designer.ru.md#trackbar)

Selects a number with a slider. Handle ValueChanged to respond to changes.

**Toolbox** → Common Controls → TrackBar. Initial size 150 × 30.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.trackBar1`.

```go
mf.trackBar1.SetRange(0, 100)
mf.trackBar1.SetValue(35)
```

Construct in code with `goforms.NewTrackBar`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

BindingSource targets · `Value`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `ValueChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) trackBar1_ValueChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.trackBar1.ValueChanged.Handle(mf.trackBar1_ValueChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `ValueChanged` | `goforms.EventArgs` | The value changed. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## TreeView

[Control reference](#api) · [Русский](designer.ru.md#treeview)

Shows a hierarchy. Pass nil for a root, then its reference for a child node.

**Toolbox** → Data → TreeView. Initial size 200 × 200.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.treeView1`.

```go
root := mf.treeView1.AddNode(nil, "Project")
mf.treeView1.AddNode(root, "Forms")
```

Construct in code with `goforms.NewTreeView`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

Collection · Nodes · `AddNode`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `NodeSelected`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) treeView1_NodeSelected(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.treeView1.NodeSelected.Handle(mf.treeView1_NodeSelected)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `NodeSelected` | `goforms.EventArgs` | A node was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |

## ViewContainer

[Control reference](#api) · [Русский](designer.ru.md#viewcontainer)

Hosts multiple pages in one area. Move through them with SelectNext and SelectPrevious.

**Toolbox** → Containers → ViewContainer. Initial size 400 × 300.

### Example

Use this code inside a form method such as `MainForm_Load`. This example uses `mf.viewContainer1`.

```go
mf.viewContainer1.AddPage("Summary")
mf.viewContainer1.SetSelectedIndex(0)
```

Construct in code with `goforms.NewViewContainer`.

### Properties

Name sets the Go field name. Bounds holds X, Y, width and height relative to the parent. Use `SetBounds` in code. Automatic layout may override these values.

Collection · Pages · `AddPage`

| Property | Go | Effect |
| --- | --- | --- |
| `anchor` | `SetAnchor` | The edges of the container this control keeps its distance to when the container is resized. `AnchorTop`, `AnchorBottom`, `AnchorLeft`, `AnchorRight` |
| `backColor` | `SetBackColor` | The color behind the control's content. Panels and layout panels paint it; Fyne's own widgets keep the theme's. |
| `contextMenu` | `SetContextMenu` | The ContextMenu that opens when the control is right-clicked. Add one from the toolbox's Menus & Toolbars group. |
| `dock` | `SetDock` | Which edge of the container the control is glued to, filling it along that edge; Fill takes what the docked siblings leave. `DockNone`, `DockTop`, `DockBottom`, `DockLeft`, `DockRight`, `DockFill` |
| `enabled` | `SetEnabled` | Whether the control responds to the user. A disabled control is drawn greyed out. |
| `font` | `SetFont` | The family, size and style of the control's text. Applied by the controls that draw their own text (Label, GroupBox's caption). |
| `foreColor` | `SetForeColor` | The color of the control's text. Only controls that draw their own text (Label, GroupBox's caption) can show it; the rest keep the theme's. |
| `padding` | `SetPadding` | The inset inside the control that its children are laid out in: one number for every side, or left, top, right, bottom. |
| `tabAlignment` | `SetTabAlignment` | Which side the tabs are drawn on, or hidden for pages switched from code. `TabsTop`, `TabsBottom`, `TabsLeft`, `TabsRight`, `TabsHidden` |
| `tabExtent` | `SetTabExtent` | How wide (or tall, for tabs at the side) the tab strip is. |
| `tabIndex` | `SetTabIndex` | The order the Tab key visits the controls in. Lower numbers come first. |
| `tabStop` | `SetTabStop` | Whether the Tab key stops on this control. |
| `visible` | `SetVisible` | Whether the control is shown. A hidden control is still drawn in the designer, faded, so it can be selected. |

### Events

Double-click to open `SelectedIndexChanged`. For a different event, press **Alt+3**. The designer connects the handler for you. Compare its signature with this example.

```go
func (mf *MainForm) viewContainer1_SelectedIndexChanged(sender any, e goforms.EventArgs) {
	// Your code
}
```

The connection in `initializeComponent()` is generated automatically. Do not register it twice.

```go
mf.viewContainer1.SelectedIndexChanged.Handle(mf.viewContainer1_SelectedIndexChanged)
```

| Event | Argument `e` | When it occurs |
| --- | --- | --- |
| `SelectedIndexChanged` | `goforms.EventArgs` | A different item was selected. |
| `Click` | `goforms.MouseEventArgs` | The control was clicked. |
| `DoubleClick` | `goforms.MouseEventArgs` | The control was double-clicked. |
| `MouseDown` | `goforms.MouseEventArgs` | A mouse button was pressed over the control. |
| `MouseUp` | `goforms.MouseEventArgs` | A mouse button was released over the control. |
| `MouseMove` | `goforms.MouseEventArgs` | The mouse moved over the control. |
| `MouseEnter` | `goforms.EventArgs` | The mouse came over the control. |
| `MouseLeave` | `goforms.EventArgs` | The mouse left the control. |
| `MouseWheel` | `goforms.MouseEventArgs` | The mouse wheel turned over the control. |
| `KeyDown` | `goforms.KeyEventArgs` | A key was pressed while the control had the focus. |
| `KeyUp` | `goforms.KeyEventArgs` | A key was released while the control had the focus. |
| `KeyPress` | `goforms.KeyPressEventArgs` | A character was typed while the control had the focus. |
| `GotFocus` | `goforms.EventArgs` | The control received the keyboard focus. |
| `LostFocus` | `goforms.EventArgs` | The control lost the keyboard focus. |
| `Resize` | `goforms.EventArgs` | The control's size changed. |
| `Move` | `goforms.EventArgs` | The control's position changed. |
| `VisibleChanged` | `goforms.EventArgs` | The control was shown or hidden. |
| `EnabledChanged` | `goforms.EventArgs` | The control was enabled or disabled. |
