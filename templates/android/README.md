# {{APP_NAME}}

## Task list on a phone

Try the list on your computer first. Add an item, tap it to mark it done and clear completed tasks. Items are kept in memory.

For an APK run **GoForms: Check Setup**. Follow the bundled instructions for the `fyne` tool and the Android NDK. Choose a unique application ID in `FyneApp.toml`, set `goforms.android.target` to the device architecture and run **GoForms: Build for Android**.

Check the field sizes on a physical device. Installing from the extension requires `adb` and a connected device with debugging authorized.

## Build and help

For a desktop window, install Go 1.23 or later and the Fyne prerequisites for your system. Run these commands in the project directory.

```sh
go mod download
go run .
```

Design the form in `Forms/MainForm/MainForm-designer.go`. Keep event handlers in `Forms/MainForm/MainForm.go`. Use **F7** for code, **Shift+F7** for the designer and **Alt+F1** for the selected control’s help.

[GoForms documentation](https://go-forms.github.io/GoForms/reference.html) · [Preparing for offline use](https://go-forms.github.io/GoForms/reference.html#offline)
