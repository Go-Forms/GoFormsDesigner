package main

import (
	"bytes"
	"encoding/json"
	"os"
	"strings"
	"testing"
)

func TestSessionReadsLatestAndNeverWrites(t *testing.T) {
	file := writeFixture(t, designerFixture)
	var stream bytes.Buffer
	err := serveForm(file, strings.NewReader(`{"id":1,"command":"open"}
{"id":2,"command":"plan","ops":[{"op":"setText","id":"lblWelcome","text":"Привет"}]}
{"id":3,"command":"apply"}
invalid
{"id":4,"command":"parse"}
`), &stream)
	if err != nil {
		t.Fatal(err)
	}
	d := json.NewDecoder(&stream)
	var replies []struct {
		ID     int
		Error  string
		Result json.RawMessage
	}
	for d.More() {
		var reply struct {
			ID     int
			Error  string
			Result json.RawMessage
		}
		if err := d.Decode(&reply); err != nil {
			t.Fatal(err)
		}
		replies = append(replies, reply)
	}
	if len(replies) != 5 || replies[0].ID != 1 || replies[2].Error == "" || replies[3].Error == "" || replies[4].ID != 4 {
		t.Fatal("request/reply order or error isolation")
	}
	var open initialState
	if err := json.Unmarshal(replies[0].Result, &open); err != nil || open.Catalog["Button"] == nil || open.Catalog["Form"] == nil || len(open.Categories) == 0 {
		t.Fatal("missing initial state", err)
	}
	var edit actionPlan
	if err := json.Unmarshal(replies[1].Result, &edit); err != nil || len(edit.Changes) != 1 || !strings.Contains(edit.Changes[0].After, "Привет") {
		t.Fatal("bad edit", err)
	}
	if bytes.Contains(replies[4].Result, []byte("Привет")) {
		t.Fatal("plan leaked into parse")
	}
	if b, err := os.ReadFile(file); err != nil || string(b) != designerFixture {
		t.Fatal("session changed disk", err)
	}
}

func TestPlanUsesPointerEventTypesAndImportAlias(t *testing.T) {
	for _, param := range []string{"*CancelEventArgs", "*GridRowCancelEventArgs", "*goforms.CancelEventArgs"} {
		file := writePair(t, designerFixture, "package mainform\nimport gf \"github.com/Go-Forms/GoForms\"\n")
		p, err := planAction(file, actionRequest{Handlers: []handlerRequest{{"handle", param}}}, true)
		if err != nil {
			t.Fatal(err)
		}
		want := "e *gf." + strings.TrimPrefix(strings.TrimPrefix(param, "*"), "goforms.")
		if len(p.Changes) != 1 || !strings.Contains(p.Changes[0].After, want) {
			t.Fatalf("%s: %+v", want, p.Changes)
		}
	}
}
