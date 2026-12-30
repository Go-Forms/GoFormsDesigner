package main

// A plan carries only the files an action actually edits. The host can reject
// a stale plan, record an exact undo step, or report a failed edit without
// touching a buffer the user is still editing.
import (
	"bytes"
	"encoding/json"
	"fmt"
	"go/format"
	"go/token"
	"os"
	"sort"
	"strings"
	"unicode/utf8"
)

type sourceChange struct {
	File   string  `json:"file"`
	Before *string `json:"before"`
	After  string  `json:"after"`
}
type sourceBatch map[string]*sourceChange

// Opening a missing file is allowed only for a new handler file.
func (b sourceBatch) open(file string, create bool) (*sourceChange, error) {
	if f := b[file]; f != nil {
		return f, nil
	}
	data, err := os.ReadFile(file)
	f := &sourceChange{File: file}
	switch {
	case err == nil:
		if !utf8.Valid(data) {
			return nil, fmt.Errorf("%s is not UTF-8", file)
		}
		original := string(data)
		f.Before = &original
		f.After = original
	case !create || !os.IsNotExist(err):
		return nil, err
	}
	b[file] = f
	return f, nil
}

func (b sourceBatch) changes() []sourceChange {
	out := []sourceChange{}
	for _, f := range b {
		if f.Before == nil || *f.Before != f.After {
			out = append(out, *f)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].File < out[j].File })
	return out
}

// CLI clients still get one commit after the complete batch was validated.
// VS Code uses "plan" instead, and checks its dirty documents before writing.
func commitChanges(changes []sourceChange) error {
	for _, c := range changes {
		current, err := os.ReadFile(c.File)
		if c.Before == nil && os.IsNotExist(err) {
			continue
		}
		if err != nil {
			return err
		}
		if c.Before == nil || *c.Before != string(current) {
			return fmt.Errorf("%s changed during this edit", c.File)
		}
	}
	for i, c := range changes {
		if err := os.WriteFile(c.File, []byte(c.After), 0o644); err != nil {
			for j := i - 1; j >= 0; j-- {
				prev := changes[j]
				if prev.Before == nil {
					_ = os.Remove(prev.File)
				} else {
					_ = os.WriteFile(prev.File, []byte(*prev.Before), 0o644)
				}
			}
			return err
		}
	}
	return nil
}

type handlerRequest struct {
	Method    string `json:"method"`
	ParamType string `json:"paramType"`
}
type actionRequest struct {
	Ops      []Op             `json:"ops"`
	Handlers []handlerRequest `json:"handlers"`
}
type actionPlan struct {
	Model    *FormModel             `json:"model"`
	Changes  []sourceChange         `json:"changes"`
	Handlers []*EnsureHandlerResult `json:"handlers,omitempty"`
}

func cmdPlan(args []string) error {
	if len(args) != 1 {
		return errUsage("plan <designer.go> (action JSON on stdin)")
	}
	var req actionRequest
	if err := json.NewDecoder(os.Stdin).Decode(&req); err != nil {
		return err
	}
	plan, err := planAction(args[0], req, true)
	if err != nil {
		return err
	}
	return printJSON(plan)
}

func planAction(file string, req actionRequest, tidy bool) (*actionPlan, error) {
	batch := sourceBatch{}
	src, err := batch.open(file, false)
	if err != nil {
		return nil, err
	}
	r, err := parseSource(file, []byte(src.After))
	if err != nil {
		return nil, err
	}
	plan := &actionPlan{}
	for _, h := range req.Handlers {
		if !token.IsIdentifier(h.Method) || h.Method == "_" {
			return nil, fmt.Errorf("invalid Go method name %q", h.Method)
		}
		if h.ParamType == "" {
			h.ParamType = "EventArgs"
		}
		arg := strings.TrimPrefix(h.ParamType, "*")
		arg = strings.TrimPrefix(arg, goformsPkg+".")
		if !token.IsIdentifier(arg) || arg == "_" || (strings.HasPrefix(h.ParamType, "*") && arg == noParams) {
			return nil, fmt.Errorf("invalid event type %q", h.ParamType)
		}
		result, err := batch.ensureHandler(file, r.model.ReceiverType, r.model.RecvVar, h.Method, h.ParamType)
		if err != nil {
			return nil, err
		}
		plan.Handlers = append(plan.Handlers, result)
	}
	// Distinct bounds changes (multi-select and keyboard repeats) have
	// disjoint ranges. They can all use one AST and one splice.
	for i := 0; i < len(req.Ops); {
		op := req.Ops[i]
		edits, err := planOp(r, op)
		if err != nil {
			return nil, fmt.Errorf("op %d (%q on %q): %w", i, op.Op, op.ID, err)
		}
		if op.Op == "rename" {
			if pc := r.controls[op.ID]; pc != nil {
				names := renamedHandlers(pc, op.ID, op.Value)
				if err := batch.renameMethods(file, r.model.ReceiverType, op.ID, op.Value, names); err != nil {
					return nil, err
				}
			}
		}
		i++
		if op.Op == "setBounds" {
			seen := map[string]bool{op.ID: true}
			for i < len(req.Ops) && req.Ops[i].Op == "setBounds" && !seen[req.Ops[i].ID] {
				next := req.Ops[i]
				more, err := planOp(r, next)
				if err != nil {
					return nil, fmt.Errorf("op %d (%q on %q): %w", i, next.Op, next.ID, err)
				}
				edits = append(edits, more...)
				seen[next.ID] = true
				i++
			}
		}
		r, err = applyToSource(r, edits)
		if err != nil {
			return nil, err
		}
	}
	if len(req.Ops) > 0 {
		if tidy {
			summary := &TidyResult{File: file}
			edits := appendStmtEdits(r, summary, nil)
			edits = appendFieldEdits(r, summary, edits)
			edits = appendCommentEdits(r, summary, edits)
			if r, err = applyToSource(r, edits); err != nil {
				return nil, err
			}
		}
		// Parents must precede their children after a move.
		order, err := planReorder(r)
		if err != nil {
			return nil, err
		}
		if r, err = applyToSource(r, order); err != nil {
			return nil, err
		}
		if r, err = applyToSource(r, unusedImports(r)); err != nil {
			return nil, err
		}
		formatted, err := format.Source(r.src)
		if err != nil {
			return nil, err
		}
		if !bytes.Equal(formatted, r.src) {
			if r, err = parseSource(file, formatted); err != nil {
				return nil, err
			}
		}
		src.After = string(formatted)
	}
	plan.Model = r.model
	plan.Changes = batch.changes()
	return plan, nil
}

func applyToSource(r *parseResult, edits []edit) (*parseResult, error) {
	if len(edits) == 0 {
		return r, nil
	}
	src, err := spliceEdits(r.src, edits)
	if err != nil {
		return nil, err
	}
	return parseSource(r.path, src)
}
