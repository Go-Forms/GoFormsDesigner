package main

import (
	"maps"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
)

// Read only the nearest go.mod. Opening a form must never download a module,
// evaluate project code or shell out to Go. New projects require v0.5 or use
// a local checkout, in which case check whether it has the dialog-key API.
func supportsFormKeys(dir string) bool {
	root, module, err := findModule(dir)
	if err != nil {
		return true
	}
	const framework = "github.com/Go-Forms/GoForms"
	if module == framework {
		return hasFormKeys(root)
	}
	data, err := os.ReadFile(filepath.Join(root, "go.mod"))
	if err != nil {
		return true
	}
	pinned := ""
	replaceVersion := ""
	block := ""
	for _, line := range strings.Split(string(data), "\n") {
		body, _, _ := strings.Cut(line, "//")
		fields := strings.Fields(body)
		if len(fields) == 0 {
			continue
		}
		if fields[0] == ")" {
			block = ""
			continue
		}
		mode := block
		if mode == "" {
			mode = fields[0]
			fields = fields[1:]
			if len(fields) == 1 && fields[0] == "(" {
				block = mode
				continue
			}
		}
		if len(fields) < 2 || strings.Trim(fields[0], "\"") != framework {
			continue
		}
		switch mode {
		case "require":
			pinned = fields[1]
		case "replace":
			arrow := slices.Index(fields, "=>")
			if arrow < 1 || arrow == len(fields)-1 {
				continue
			}
			if arrow == 2 && pinned != "" && fields[1] != pinned {
				continue
			}
			target := strings.TrimSpace(strings.SplitN(body, "=>", 2)[1])
			if strings.HasPrefix(target, "\"") {
				if path, err := strconv.Unquote(target); err == nil {
					target = path
				}
			} else if arrow+2 < len(fields) && strings.HasPrefix(fields[len(fields)-1], "v") {
				replaceVersion = fields[len(fields)-1]
				continue
			}
			if !filepath.IsAbs(target) {
				target = filepath.Join(root, target)
			}
			return hasFormKeys(target)
		}
	}
	if replaceVersion != "" {
		pinned = replaceVersion
	}
	if pinned == "" {
		return true
	}
	parts := strings.SplitN(strings.TrimPrefix(strings.Trim(pinned, "\""), "v"), ".", 3)
	if len(parts) < 2 {
		return false
	}
	major, merr := strconv.Atoi(parts[0])
	minor, nerr := strconv.Atoi(parts[1])
	return merr == nil && nerr == nil && (major > 0 || major == 0 && minor >= 5)
}

func hasFormKeys(root string) bool {
	_, err := os.Stat(filepath.Join(root, "form_keys.go"))
	return err == nil
}

// Keep the full catalogue immutable: separate forms in one workspace can
// depend on different releases. Restrict only the choices in the inspector;
// parsing never discards unfamiliar user code.
func projectCatalog(dir string) map[string]*ControlDesc {
	out := editorCatalog()
	if supportsFormKeys(dir) {
		return out
	}
	form := out["Form"]
	form.Setters = maps.Clone(form.Setters)
	form.Kinds = maps.Clone(form.Kinds)
	for _, method := range []string{"SetKeyPreview", "SetAcceptButton", "SetCancelButton"} {
		name := form.Setters[method]
		delete(form.Setters, method)
		delete(form.Kinds, name)
		delete(form.Descriptions, name)
	}
	hide := func(d *ControlDesc, events ...string) {
		d.Events = slices.DeleteFunc(d.Events, func(name string) bool { return slices.Contains(events, name) })
		d.OwnEventCount = len(d.Events)
		for _, ev := range events {
			delete(d.EventArgs, ev)
			delete(d.Descriptions, ev)
		}
	}
	hide(form, "KeyPress", "PreviewKeyPress", "PreviewKeyDown")
	hide(out["BindingSource"], "ItemChanged", "DataError")
	return out
}
