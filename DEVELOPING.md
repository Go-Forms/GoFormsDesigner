# Developing GoForms Designer

Read the [user guide and control reference](docs/designer.md) or [русское руководство](docs/designer.ru.md) to try the product.

## Build and test both repositories

Use sibling directories `GoForms` and `GoFormsDesigner`, or point `GOFORMS_DIR` at a local GoForms checkout. Install Node.js 22 or later, npm and Go 1.23 or later. Desktop builds and race detection also require a working native toolchain. From the extension directory run

```sh
npm ci
npm run verify:all -- --desktop
```

Omit `--desktop` for a headless checkout. From the library directory use `npm --prefix ../GoFormsDesigner run verify:all -- --desktop`. The repositories keep their own histories, modules, dependencies and versions.

The joint check typechecks the host, verifies the manuals, runs the Node and Go tests, builds the helper, exercises library examples, checks the form round trip, generates projects and packages the VSIX. The template checks build against the released Go module as well as a local checkout, when available. They compile the manual examples, event signatures and snippet defaults. Builds use read-only module files. On a prepared computer set `GOPROXY=off` to make a missing cached dependency fail immediately.

To work on a library version that has not been published yet, set `GOFORMS_DIR` and run `npm run test:templates -- --local-only --desktop`. A local pass alone cannot verify the public starter dependencies. When upgrading a starter, refresh `templates/common/go.mod` and `go.sum` from a small app that imports the published version. Keep the module and optional local replacement tokens. Verify a new project with no local replacement of GoForms.

## Short development cycle

| Command | Scope |
| --- | --- |
| `npm run watch` | Rebuild `dist/extension.js` on host edits. Launch an Extension Development Host with F5 |
| `npm run typecheck` | TypeScript against the minimum VS Code API |
| `npm test` | Manifest, source, webview interactions, layout parity and documentation links |
| `go test -C tool ./...` | AST operations and JSON protocols. Set `GOFORMS_DIR` to include compilation against the library |
| `go test -C tool -race -count=1 ./...` | Race detector for the native helper tests |
| `npm run docs` | Regenerate the API sections in both manuals, leaving the introductions intact |
| `npm run check:docs` | Detect stale generated sections or missing control examples |
| `npm run test:templates` | Generate all starter projects and build WebAssembly using the published module |
| `npm run benchmark -- 121` | Compare a one-shot edit plan and an open session on the same form |
| `npm run package` and `npm run check:package` | Create and inspect the VSIX, then build the packaged helper offline |

Use the installed VS Code CLI and PowerShell 7 or later to exercise a clean profile on a desktop computer.

```powershell
./scripts/check-editor.ps1 -Desktop
```

The script installs the VSIX matching `package.json`, creates a project from its templates, activates the extension and checks commands, designer, navigation, local help, theme, languages and builds. Paths for extensions and settings are temporary. Use `-Android` to create the Android template and check its ARM64 APK with the installed NDK and fyne CLI. The test stops before installation. Use `-Keep` for a failed run you need to inspect. After publication add `-Marketplace` to install the exact version from the gallery instead of the local package.

## Editing architecture

1. `media/workbench.js` owns tool windows, toolbar, resizing and focus. `media/toolbox.js` owns search and favorites. `media/designer.js` coordinates the canvas, selection, properties and events. `media/theme.js` edits application themes. The webviews send structured operations.
2. `src/designerEditorProvider.ts` serializes messages for an open form. `src/layoutSession.ts` talks to a private Go process over stdin and stdout. `src/goTool.ts` caches its binary in VS Code global storage and shares the first build between editors.
3. `tool/session.go` reads the form, catalog and project controls. `tool/plan.go` uses the Go AST to prepare changes to the layout and affected methods. The session supports read-only `open`, `parse` and `plan` calls. See the [protocol and standalone tools](tool/README-tool.md).
4. `src/history.ts` checks for dirty editor buffers and changed disk contents before writing affected files. Undo and redo compare the expected versions again. Keep tests for hand edits outside the layout, operations across several files and cancellation before applying a plan.
5. `src/scaffold.ts` creates a new project in a temporary directory, using `templates/common` plus the selected project and optional styles. `src/templateText.ts` supplies translated starter content. `src/build.ts` runs desktop, WebAssembly and Android builds.

The helper selects capabilities from the nearest module. When adding a property or event, update `tool/catalog.go`, the parser and writer, descriptions in both languages and `tool/compat.go` where earlier library versions need a narrower selection. Test changes with a real generated project. The designer should preserve code it does not understand.

## Preview and documentation

Compare the JS implementations of column sizing, docking, flow and table layout against the GoForms tests. Regenerate the corresponding `test/*-golden.json` fixtures from the library with `go test -run TestGolden .` and check the diff. The webview tests use the DOM shim in `testlib`. Keep keyboard, selection and error recovery tests beside each interaction change.

The two files `docs/designer.ru.md` and `docs/designer.md` each contain a complete user guide and control reference. Edit the introduction above the generated marker directly. Update `scripts/control-examples.cjs`, `media/translations.js`, `media/ui.js` and the Go catalog for the generated part, then run `npm run docs`. Keep each type heading equal to the Go type. The Alt+F1 command uses the lowercase heading as its anchor. Tests check cross-language links and packaged assets.

## Measuring edit latency

`scripts/benchmark.cjs` builds a helper and repeatedly prepares the same change on the example form. It discards three warm-up iterations per method and checks that every result contains the expected coordinates and that the source stays unchanged. The one-shot command and the session use the same edit code.

| Windows x64, 19 controls | Observations | Median | 95th percentile |
| --- | ---: | ---: | ---: |
| New Go process, first run | 120 | 40.77 ms | 74.63 ms |
| Reused Go session, first run | 120 | 1.73 ms | 15.87 ms |
| New Go process, second run | 121 | 23.06 ms | 52.19 ms |
| Reused Go session, second run | 121 | 1.30 ms | 2.11 ms |

The first run used the upper middle sample as its median. The current benchmark averages the two middle samples for even counts.

This local measurement includes process communication, file reads, parsing, edits in memory and JSON. It excludes disk writes, webview rendering and user input. Machine load, antivirus and cache state affect the figures. Repeat on the machines used for development before drawing conclusions about end-to-end responsiveness.

## Release

1. Update `package.json` and `package-lock.json` together, then add a `## X.Y.Z` section in `CHANGELOG.md`. Review `node scripts/release-notes.cjs`.
2. Run the joint check and the installed-editor check. Push the reviewed commit and inspect CI on Windows, Linux and macOS. CI attaches an installable VSIX.
3. If uploading through the publisher portal, use the checked VSIX under the existing `goforms.goforms-designer` listing. Verify that the publisher and version are correct.
4. Push a matching annotated `vX.Y.Z` tag. The release workflow checks the version, tests and packages the extension and attaches the VSIX to the GitHub release. Configured `VSCE_PAT` and `OVSX_PAT` enable registry publication. The VS Code publish step accepts a version already submitted manually. Keep publishing credentials in the repository's secret store.
5. Confirm the release asset and run `./scripts/check-editor.ps1 -Marketplace -Desktop` after the Marketplace lists the version.
