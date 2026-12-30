// Command goformsdesigner is the headless engine behind the GoForms VS Code
// extension: it parses and edits *-designer.go files (see parse.go/apply.go)
// and manages paired event-handler stub methods (see ensurehandler.go). It
// is a plain CLI so the extension can shell out to it as a subprocess and
// exchange JSON over stdout/stdin, without embedding a Go parser in
// TypeScript.
//
// Usage:
//
//	goformsdesigner parse <designer.go>
//	goformsdesigner plan <designer.go>    (returns edits without touching the project)
//	goformsdesigner apply <designer.go>   (ops JSON array on stdin)
//	goformsdesigner ensure-handler <designer.go> <receiverType> <recvVar> <method> [paramType|none]
//	goformsdesigner tidy <designer.go>
//	goformsdesigner theme-parse <name-styles.go>
//	goformsdesigner theme-plan <name-styles.go>  (returns edits without touching the project)
//	goformsdesigner theme-apply <name-styles.go>   (ops JSON array on stdin)
//	goformsdesigner set-startup <main.go> <designer.go>
//	goformsdesigner project-controls <file-or-dir-in-module>
//	goformsdesigner project-types <file-or-dir-in-module>
//	goformsdesigner catalog
//	goformsdesigner categories
package main

import (
	"encoding/json"
	"io"
	"os"
	"path/filepath"
)

func main() {
	if len(os.Args) < 2 {
		stderrf("usage: goformsdesigner session|parse|plan|apply|tidy|theme-parse|theme-plan|theme-apply|ensure-handler|set-startup|project-controls|project-types|catalog|categories ...")
		os.Exit(2)
	}

	var err error
	switch os.Args[1] {
	case "session":
		if len(os.Args) != 3 {
			err = errUsage("session <designer.go>")
		} else {
			err = serveForm(os.Args[2], os.Stdin, os.Stdout)
		}
	case "parse":
		err = cmdParse(os.Args[2:])
	case "plan":
		err = cmdPlan(os.Args[2:])
	case "apply":
		err = cmdApply(os.Args[2:])
	case "tidy":
		err = cmdTidy(os.Args[2:])
	case "theme-parse":
		err = cmdThemeParse(os.Args[2:])
	case "theme-plan":
		err = cmdThemePlan(os.Args[2:])
	case "theme-apply":
		err = cmdThemeApply(os.Args[2:])
	case "ensure-handler":
		err = cmdEnsureHandler(os.Args[2:])
	case "set-startup":
		err = cmdSetStartup(os.Args[2:])
	case "project-controls":
		err = cmdProjectControls(os.Args[2:])
	case "project-types":
		err = cmdProjectTypes(os.Args[2:])
	case "catalog":
		err = cmdCatalog()
	case "categories":
		err = cmdCategories()
	default:
		stderrf("unknown command %q", os.Args[1])
		os.Exit(2)
	}
	if err != nil {
		stderrf("error: %v", err)
		os.Exit(1)
	}
}

func cmdParse(args []string) error {
	if len(args) != 1 {
		return errUsage("parse <designer.go>")
	}
	r, err := parseFile(args[0])
	if err != nil {
		return err
	}
	return printJSON(r.model)
}

func cmdApply(args []string) error {
	if len(args) != 1 {
		return errUsage("apply <designer.go> (ops JSON array on stdin)")
	}
	raw, err := io.ReadAll(os.Stdin)
	if err != nil {
		return err
	}
	var ops []Op
	if err := json.Unmarshal(raw, &ops); err != nil {
		return err
	}
	plan, err := planAction(args[0], actionRequest{Ops: ops}, true)
	if err != nil {
		return err
	}
	if err := commitChanges(plan.Changes); err != nil {
		return err
	}
	return printJSON(plan.Model)
}

// cmdTidy is the same cleanup on demand, for the "GoForms: Tidy Designer
// File" command and for files edited by hand outside the designer.
func cmdTidy(args []string) error {
	if len(args) != 1 {
		return errUsage("tidy <designer.go>")
	}
	res, err := tidyFile(args[0])
	if err != nil {
		return err
	}
	return printJSON(res)
}

func cmdEnsureHandler(args []string) error {
	if len(args) < 4 || len(args) > 5 {
		// paramType "none" generates a parameterless stub - see noParams.
		return errUsage("ensure-handler <designer.go> <receiverType> <recvVar> <method> [paramType|none]")
	}
	paramType := "goforms.EventArgs"
	if len(args) == 5 {
		paramType = args[4]
	}
	res, err := ensureHandler(args[0], args[1], args[2], args[3], paramType)
	if err != nil {
		return err
	}
	return printJSON(res)
}

// cmdSetStartup points main.go's goforms.Run at a form ("Set as Startup
// Form").
func cmdSetStartup(args []string) error {
	if len(args) != 2 {
		return errUsage("set-startup <main.go> <designer.go>")
	}
	res, err := setStartup(args[0], args[1])
	if err != nil {
		return err
	}
	return printJSON(res)
}

// cmdThemeParse reads a project's <name>-styles.go into the flat field list
// the theme editor renders.
func cmdThemeParse(args []string) error {
	if len(args) != 1 {
		return errUsage("theme-parse <name-styles.go>")
	}
	r, err := parseThemeFile(args[0])
	if err != nil {
		return err
	}
	return printJSON(r.model)
}

func cmdThemePlan(args []string) error {
	if len(args) != 1 {
		return errUsage("theme-plan <name-styles.go> (ops JSON array on stdin)")
	}
	var ops []ThemeOp
	if err := json.NewDecoder(os.Stdin).Decode(&ops); err != nil {
		return err
	}
	plan, err := planTheme(args[0], ops)
	if err != nil {
		return err
	}
	return printJSON(plan)
}

func cmdThemeApply(args []string) error {
	if len(args) != 1 {
		return errUsage("theme-apply <name-styles.go> (ops JSON array on stdin)")
	}
	raw, err := io.ReadAll(os.Stdin)
	if err != nil {
		return err
	}
	var ops []ThemeOp
	if err := json.Unmarshal(raw, &ops); err != nil {
		return err
	}
	model, err := applyThemeOps(args[0], ops)
	if err != nil {
		return err
	}
	return printJSON(model)
}

// cmdCatalog dumps the known control type table so the extension's toolbox
// palette and property panel can build themselves from a single source of
// truth instead of duplicating this list in TypeScript.
// cmdCatalog emits the palette with each type's Events already merged with
// the inherited ControlBase ones and EventArgs filled in for every entry, so
// the webview needs no second source of truth for what a control can raise
// or what argument type a generated handler must take.
func cmdCatalog() error {
	return printJSON(editorCatalog())
}

func editorCatalog() map[string]*ControlDesc {
	out := make(map[string]*ControlDesc, len(catalog))
	for name, desc := range catalog {
		out[name] = mergedDesc(name, desc)
	}

	// The Form under a reserved key. It is not a control - it cannot be
	// added, removed, renamed or parented - so it is not in `catalog` and
	// the toolbox skips this key by name. Serving it here means the property
	// panel builds the form's own groups from the same data as every other
	// type instead of hardcoding a second list in the webview.
	form := *formDesc
	form.Events = allEventsFor(formDesc)
	form.OwnEventCount = len(formDesc.Events)
	form.EventArgs = map[string]string{}
	for _, ev := range form.Events {
		if t, ok := eventArgType(formDesc, ev); ok {
			form.EventArgs[ev] = t
		}
	}
	form.Descriptions = descriptionsFor("Form", propNames(&form), form.Events)
	out["Form"] = &form

	return out
}

// mergedDesc is a type as the webview gets it: with the inherited
// ControlBase properties and events merged in, EventArgs filled in for every
// event, and the help text for each.
func mergedDesc(name string, desc *ControlDesc) *ControlDesc {
	merged := *desc
	// Merge the inherited ControlBase properties into every type, so the
	// webview has a single source of truth for what is editable.
	merged.Setters = map[string]string{}
	for m, p := range desc.Setters {
		merged.Setters[m] = p
	}
	merged.Kinds = map[string]string{}
	for p, k := range desc.Kinds {
		merged.Kinds[p] = k
	}
	merged.Enums = map[string][]string{}
	for p, v := range desc.Enums {
		merged.Enums[p] = v
	}
	// A tray component is not a ControlBase: it has no Anchor, no Dock
	// and no tab stop, and offering them would write calls that do not
	// compile.
	if !desc.NonVisual {
		for m, p := range baseProps {
			merged.Setters[m] = p
			merged.Kinds[p] = basePropKinds[p]
			if v, ok := basePropEnums[p]; ok {
				merged.Enums[p] = v
			}
		}
	}
	merged.OwnEventCount = len(desc.Events)
	merged.Events = allEventsFor(desc)
	merged.EventArgs = map[string]string{}
	for _, ev := range merged.Events {
		if t, ok := eventArgType(desc, ev); ok {
			merged.EventArgs[ev] = t
		}
	}
	merged.Descriptions = descriptionsFor(name, propNames(&merged), merged.Events)
	return &merged
}

// cmdProjectControls lists the project's own controls (see project.go), in
// the shape the catalog command gives every framework type.
func cmdProjectControls(args []string) error {
	if len(args) != 1 {
		return errUsage("project-controls <file-or-dir-in-module>")
	}
	dir := args[0]
	if st, err := os.Stat(dir); err == nil && !st.IsDir() {
		dir = filepath.Dir(dir)
	}
	found, err := projectControls(dir)
	if err != nil {
		return err
	}
	out := map[string]*ControlDesc{}
	for _, d := range found {
		out[d.Type] = mergedDesc(d.Type, d)
	}
	return printJSON(out)
}

// cmdProjectTypes lists the project's structs a grid can be bound to.
func cmdProjectTypes(args []string) error {
	if len(args) != 1 {
		return errUsage("project-types <file-or-dir-in-module>")
	}
	dir := args[0]
	if st, err := os.Stat(dir); err == nil && !st.IsDir() {
		dir = filepath.Dir(dir)
	}
	types, err := projectTypes(dir)
	if err != nil {
		return err
	}
	if types == nil {
		types = []DataType{}
	}
	return printJSON(types)
}

// cmdCategories emits the toolbox groups in display order, so the designer's
// Controls tab doesn't have to hardcode either the names or their sequence.
func cmdCategories() error {
	return printJSON(categoryOrder)
}

func printJSON(v any) error {
	enc := json.NewEncoder(os.Stdout)
	enc.SetIndent("", "  ")
	return enc.Encode(v)
}

type usageError string

func (e usageError) Error() string { return "usage: goformsdesigner " + string(e) }

func errUsage(s string) error { return usageError(s) }

// propNames lists every property a type can write, whichever way it writes
// it - the same set the property panel shows.
func propNames(desc *ControlDesc) []string {
	var out []string
	for _, p := range desc.Setters {
		out = append(out, p)
	}
	for _, p := range desc.Fields {
		out = append(out, p)
	}
	for p := range desc.Calls {
		out = append(out, p)
	}
	out = append(out, desc.Special...)
	return append(out, desc.CtorProps...)
}
