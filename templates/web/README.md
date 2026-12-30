# {{APP_NAME}}

## Task list in a browser

Open the **Run** menu and choose the browser target. Wait for the build to finish and the local page to open. Use a browser with WebAssembly and WebGL.

Type a task and choose **Add**. Click a row to mark it done. **Clear done** removes checked rows. Items are kept in memory.

Edit `wasm/index.html`. The extension generates `build/wasm` containing HTML, `wasm_exec.js` and `{{MODULE}}.wasm`. To deploy, serve the contents of the entire directory over HTTP.

## Build and help

For a desktop window, install Go 1.23 or later and the Fyne prerequisites for your system. Run these commands in the project directory.

```sh
go mod download
go run .
```

Design the form in `Forms/MainForm/MainForm-designer.go`. Keep event handlers in `Forms/MainForm/MainForm.go`. Use **F7** for code, **Shift+F7** for the designer and **Alt+F1** for the selected control’s help.

[GoForms documentation](https://go-forms.github.io/GoForms/reference.html) · [Preparing for offline use](https://go-forms.github.io/GoForms/reference.html#offline)
