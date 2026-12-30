package main

import (
	"fmt"
	"go/ast"
	"go/token"
	"strings"
	"unicode"
)

// planRename renames a control: its struct field, every `<recv>.<old>`
// reference in the designer file, and - because the designer generates
// handler names from the control's name - any wired handler still called
// `<old>_<Event>`.
//
// planAction stages accompanying method edits in the same source batch.
func planRename(r *parseResult, op Op) ([]edit, error) {
	oldID := op.ID
	newID := op.Value

	pc, err := mustControl(r, oldID)
	if err != nil {
		return nil, err
	}
	if err := validateControlName(newID); err != nil {
		return nil, err
	}
	if newID == oldID {
		return nil, nil
	}
	if _, taken := r.controls[newID]; taken {
		return nil, fmt.Errorf("a control named %q already exists", newID)
	}
	if _, taken := r.groups[newID]; taken {
		return nil, fmt.Errorf("a radio group named %q already exists", newID)
	}

	// Refactor designer selectors only when the base is this form.
	if _, exists := findStructFieldIdent(r, newID); exists {
		return nil, fmt.Errorf("a field named %q already exists", newID)
	}
	names := renamedHandlers(pc, oldID, newID)
	names[oldID] = newID
	var edits []edit
	for _, decl := range r.file.Decls {
		fd, ok := decl.(*ast.FuncDecl)
		if !ok || !receiverIs(fd, r.model.ReceiverType) {
			continue
		}
		if err := checkRenameTarget(fd, names); err != nil {
			return nil, err
		}
		edits = receiverSelectors(fd, r.fset, names, edits)
	}
	fieldPos, ok := findStructFieldIdent(r, oldID)
	if !ok {
		return nil, fmt.Errorf("could not find the struct field for %q", oldID)
	}
	edits = append(edits, edit{offset(r.fset, fieldPos.Pos()), offset(r.fset, fieldPos.End()), newID})
	return edits, nil
}

func checkRenameTarget(fd *ast.FuncDecl, names map[string]string) error {
	for _, next := range names {
		if fd.Name.Name == next {
			return fmt.Errorf("a method named %q already exists", next)
		}
	}
	return nil
}

// renamedHandlers lists the `<old>_<Event>` -> `<new>_<Event>` method
// renames a rename implies, for the paired file.
func renamedHandlers(pc *pcontrol, oldID, newID string) map[string]string {
	out := map[string]string{}
	for _, handler := range pc.spec.Events {
		if strings.HasPrefix(handler, oldID+"_") {
			out[handler] = newID + strings.TrimPrefix(handler, oldID)
		}
	}
	return out
}

// A field rename and all uses in receiver methods form a single undo step.
// If handwritten code is dirty, FormHistory refuses the entire change.
func (b sourceBatch) renameMethods(designerPath, receiverType, oldID, newID string, handlers map[string]string) error {
	if oldID == newID {
		return nil
	}
	sources, err := b.formSources(designerPath, receiverType)
	if err != nil {
		return err
	}
	names := map[string]string{oldID: newID}
	for old, next := range handlers {
		names[old] = next
	}
	for _, src := range sources {
		var edits []edit
		for _, fd := range src.methods {
			if err := checkRenameTarget(fd, names); err != nil {
				return err
			}
			if name, ok := handlers[fd.Name.Name]; ok {
				edits = append(edits, edit{offset(src.fset, fd.Name.Pos()), offset(src.fset, fd.Name.End()), name})
			}
			edits = receiverSelectors(fd, src.fset, names, edits)
		}
		if len(edits) == 0 {
			continue
		}
		if src.generated {
			return fmt.Errorf("cannot rename a member in generated file %s", src.file.File)
		}
		buf, err := spliceEdits([]byte(src.file.After), edits)
		if err != nil {
			return err
		}
		src.file.After = string(buf)
	}
	return nil
}

// validateGoIdent rejects names that wouldn't compile as a struct field, so
// a bad rename is refused up front instead of corrupting the file.
func validateGoIdent(name string) error {
	if name == "_" {
		return fmt.Errorf("a blank identifier cannot be used as a control name")
	}
	if name == "" {
		return fmt.Errorf("the new name is empty")
	}
	for i, r := range name {
		if i == 0 && !unicode.IsLetter(r) && r != '_' {
			return fmt.Errorf("%q is not a valid Go identifier: it must start with a letter or underscore", name)
		}
		if !unicode.IsLetter(r) && !unicode.IsDigit(r) && r != '_' {
			return fmt.Errorf("%q is not a valid Go identifier: %q is not allowed", name, r)
		}
	}
	if goKeywords[name] {
		return fmt.Errorf("%q is a Go keyword", name)
	}
	return nil
}

// validateControlName is validateGoIdent plus the names a control may not
// take because the form already has them.
//
// A designer file's receiver embeds *goforms.Form, so every exported member
// of Form and ControlBase is promoted onto it. A struct field of the same
// name wins over the promoted member at depth 0 - quietly, with no error at
// the declaration - and the call sites break instead: name a button
// `AddControl` and `mf.AddControl(mf.other)` stops compiling, taking the
// whole file with it.
func validateControlName(name string) error {
	if err := validateGoIdent(name); err != nil {
		return err
	}
	if formMembers[name] {
		return fmt.Errorf("%q is already a member of the form (it comes from goforms.Form), "+
			"and a control by that name would hide it", name)
	}
	return nil
}

// formMembers are the exported methods and event fields a designer file's
// receiver inherits from the embedded *goforms.Form - i.e. every name a
// control field would shadow.
//
// It is a list rather than something derived, because the tool never loads
// the framework: it edits source text and has no idea what goforms.Form
// looks like. If Form grows a member, this grows with it; missing one costs
// a confusing compile error in a file the designer wrote, not corruption.
var formMembers = map[string]bool{
	// ControlBase and ContainerControl, promoted through Form.
	"AddControl": true, "RemoveControl": true, "Controls": true,
	"Anchor": true, "SetAnchor": true, "Dock": true, "SetDock": true,
	"Padding": true, "SetPadding": true, "Bounds": true, "SetBounds": true,
	"SetLocation": true, "SetSize": true, "Object": true, "Events": true,
	"Name": true, "SetName": true, "Tag": true, "SetTag": true,
	"Visible": true, "SetVisible": true, "Enabled": true, "SetEnabled": true,
	"Font": true, "SetFont": true, "FontSupported": true,
	"ForeColor": true, "SetForeColor": true, "BackColor": true, "SetBackColor": true,
	"TabIndex": true, "SetTabIndex": true, "TabStop": true, "SetTabStop": true,
	"SetContextMenu": true, "ContextMenuSupported": true, "ResetLayoutBaseline": true,
	"AutoScroll": true, "SetAutoScroll": true,

	// Form's own.
	"Form": true, "initializeComponent": true, "Show": true, "ShowDialog": true, "Hide": true, "Close": true,
	"CloseWithResult": true, "DialogResult": true, "CenterOnScreen": true,
	"ClientSize": true, "SetClientSize": true, "SetFixedSize": true,
	"SetIcon": true, "SetMainMenu": true, "Text": true, "SetText": true,
	"Window": true,
}

// The form's events are fields, not methods, and shadow just the same - so
// they come from the one table that already lists them rather than being
// written out again here.
func init() {
	for name := range baseEvents {
		formMembers[name] = true
	}
	for _, name := range []string{"Load", "Shown", "Closing", "Closed"} {
		formMembers[name] = true
	}
}

var goKeywords = map[string]bool{
	"break": true, "case": true, "chan": true, "const": true, "continue": true,
	"default": true, "defer": true, "else": true, "fallthrough": true, "for": true,
	"func": true, "go": true, "goto": true, "if": true, "import": true,
	"interface": true, "map": true, "package": true, "range": true, "return": true,
	"select": true, "struct": true, "switch": true, "type": true, "var": true,
}

// findStructFieldIdent locates the identifier of a control's struct field so
// the declaration can be renamed along with every use.
func findStructFieldIdent(r *parseResult, id string) (*ast.Ident, bool) {
	for _, decl := range r.file.Decls {
		gd, ok := decl.(*ast.GenDecl)
		if !ok || gd.Tok != token.TYPE {
			continue
		}
		for _, spec := range gd.Specs {
			ts, ok := spec.(*ast.TypeSpec)
			if !ok || ts.Name.Name != r.model.ReceiverType {
				continue
			}
			st, ok := ts.Type.(*ast.StructType)
			if !ok {
				continue
			}
			for _, field := range st.Fields.List {
				for _, name := range field.Names {
					if name.Name == id {
						return name, true
					}
				}
			}
		}
	}
	return nil, false
}
