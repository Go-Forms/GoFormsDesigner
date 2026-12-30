# {{APP_NAME}}

## Contest participants

Filter by participant or team and select a row. Change the score in the details panel. Valid scores are integers from 0 to 100. Press **Enter** in a details field to update the list or **Esc** to discard the edit.

**Use Save CSV… to write the changes to a file.** The export includes every record, even those hidden by search. Each launch starts with sample data. Open your saved CSV to continue.

Use UTF-8 and semicolon separators. Each ID must be unique and between 1 and 999999.

```csv
ID;Name;Team;Score
1;Polina Sokolova;Vector;95
```

In `Forms/MainForm`, see `participants.csv` for sample records, `model.go` for search, ordering and validation, `files.go` for import and export, and `MainForm.go` for event handlers. Try editing a score, exporting the file and reopening it.

## Build and help

For a desktop window, install Go 1.23 or later and the Fyne prerequisites for your system. Run these commands in the project directory.

```sh
go mod download
go run .
```

Design the form in `Forms/MainForm/MainForm-designer.go`. Keep event handlers in `Forms/MainForm/MainForm.go`. Use **F7** for code, **Shift+F7** for the designer and **Alt+F1** for the selected control’s help.

[GoForms documentation](https://go-forms.github.io/GoForms/reference.html) · [Preparing for offline use](https://go-forms.github.io/GoForms/reference.html#offline)
