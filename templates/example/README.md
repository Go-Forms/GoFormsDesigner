# {{APP_NAME}}

## Two forms

Enter a name and press **Enter**. The greeting button is assigned with `SetAcceptButton`. Choose **About** and inspect `showAbout` in `Forms/MainForm/MainForm.go`. The button and the menu item use the same method to open a second form with `ShowDialogAsync`.

The timer starts in `MainForm_Load` and stops in `MainForm_Closing`. Try adding a button that resets the progress bar.

## Build and help

For a desktop window, install Go 1.23 or later and the Fyne prerequisites for your system. Run these commands in the project directory.

```sh
go mod download
go run .
```

Design the form in `Forms/MainForm/MainForm-designer.go`. Keep event handlers in `Forms/MainForm/MainForm.go`. Use **F7** for code, **Shift+F7** for the designer and **Alt+F1** for the selected control’s help.

[GoForms documentation](https://go-forms.github.io/GoForms/reference.html) · [Preparing for offline use](https://go-forms.github.io/GoForms/reference.html#offline)
