# goformsdesigner

The helper CLI behind the GoForms Designer extension. It parses
`*-designer.go` into a JSON model, applies edits back to the source, keeps
the paired handler stubs in step, and reports the control catalogue.
Go owns the syntax tree. The extension host checks and commits planned
file changes, including those that cross multiple source files.

**This directory is the only copy.** The extension builds this source on
first activation and caches the binary in its global storage, rebuilding it
whenever a file here is newer (see `src/goTool.ts`).

## Editing a form

The host starts `goformsdesigner session MainForm-designer.go` once per
open form. Input and output are one JSON object per line. Each reply
carries the same `id` and either `result` or `error`.

```json
{"id":1,"command":"open"}
{"id":2,"command":"parse"}
{"id":3,"command":"plan","ops":[{"op":"rename","id":"button1","value":"btnSave"}]}
```

`open` loads the source, model, project-aware catalog and ordered categories.
`parse` refreshes the model. `plan` rereads the source and computes the edits
in memory. A change contains a path, the expected previous contents (`null`
for a new file) and the proposed contents. The host checks unsaved documents
and disk contents before writing or undoing. A request cannot choose a new
project path or ask the session to write files. End the session by closing
stdin.

For a single plan, pipe the same object without `id` and `command` to
`go run . plan MainForm-designer.go`. Use a disposable project to try the
standalone write commands below.

## Commands

    go run . parse   MainForm-designer.go       # the form model, as JSON
    go run . apply   MainForm-designer.go       # ops JSON array on stdin
    go run . tidy    MainForm-designer.go       # drop redundant statements
    go run . ensure-handler MainForm-designer.go MainForm mf btn_Click MouseEventArgs
    go run . set-startup main.go Forms/SettingsForm/SettingsForm-designer.go
    go run . project-controls Forms/MainForm    # the project's own controls
    go run . catalog                            # every control type
    go run . categories                         # toolbox groups, in order

`apply` runs `tidy` itself once the batch has landed, so the litter an edit
creates never outlives it. Both are atomic: a failure leaves the file exactly
as it was.

    echo '[{"op":"setBounds","id":"btn1","x":10,"y":10,"w":80,"h":30}]' \
      | go run . apply MainForm-designer.go
