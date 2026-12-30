package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"path/filepath"
)

// A process is private to one form. Its input has no write method or path
// argument. Each edit is planned against fresh disk contents, and VS Code
// checks the before-images and editor buffers before committing the plan.
type sessionRequest struct {
	ID      int    `json:"id"`
	Command string `json:"command"`
	actionRequest
}

type sessionReply struct {
	ID     int    `json:"id"`
	Result any    `json:"result,omitempty"`
	Error  string `json:"error,omitempty"`
}

type initialState struct {
	Source     string                  `json:"source"`
	Model      *FormModel              `json:"model"`
	Catalog    map[string]*ControlDesc `json:"catalog"`
	Categories []string                `json:"categories"`
}

func readForm(file string, req sessionRequest) (any, error) {
	switch req.Command {
	case "open":
		// Rescanning must forget components that were deleted since the last scan.
		for key, desc := range catalog {
			if desc.Custom != nil {
				delete(catalog, key)
			}
		}
		categories := categoryOrder
		if found, err := projectControls(filepath.Dir(file)); err == nil && len(found) > 0 {
			categories = append([]string{CategoryProject}, categories...)
		}
		r, err := parseFile(file)
		if err != nil {
			return nil, err
		}
		return initialState{Source: string(r.src), Model: r.model, Catalog: projectCatalog(filepath.Dir(file)), Categories: categories}, nil
	case "parse":
		r, err := parseFile(file)
		if err != nil {
			return nil, err
		}
		return r.model, nil
	case "plan":
		return planAction(file, req.actionRequest, true)
	default:
		return nil, fmt.Errorf("unknown read operation %q", req.Command)
	}
}

// A newline bounds each request, including a malformed one. Errors belong
// to one request and the session can continue after a failed edit.
func serveForm(file string, r io.Reader, w io.Writer) error {
	lines := bufio.NewScanner(r)
	lines.Buffer(make([]byte, 64*1024), 32<<20)
	out := json.NewEncoder(w)
	out.SetEscapeHTML(false)
	for lines.Scan() {
		var req sessionRequest
		err := json.Unmarshal(lines.Bytes(), &req)
		reply := sessionReply{ID: req.ID}
		if err == nil {
			reply.Result, err = readForm(file, req)
		}
		if err != nil {
			reply.Result = nil
			reply.Error = err.Error()
		}
		if err := out.Encode(reply); err != nil {
			return err
		}
	}
	return lines.Err()
}
