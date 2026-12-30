# {{APP_NAME}}

## First button

Open `Forms/MainForm/MainForm-designer.go` in the visual designer. Choose **Add a text box and a button** below the form. Double-click the new button and add this line inside the generated method.

```go
mf.textBox1.SetText("Hello!")
```

Save the file, press **Shift+F7** and choose **Run**. Click the button in the running app to see the greeting.

## Build and help

For a desktop window, install Go 1.23 or later and the Fyne prerequisites for your system. Run these commands in the project directory.

```sh
go mod download
go run .
```

Design the form in `Forms/MainForm/MainForm-designer.go`. Keep event handlers in `Forms/MainForm/MainForm.go`. Use **F7** for code, **Shift+F7** for the designer and **Alt+F1** for the selected control’s help.

[GoForms documentation](https://go-forms.github.io/GoForms/reference.html) · [Preparing for offline use](https://go-forms.github.io/GoForms/reference.html#offline)
