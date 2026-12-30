package main

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
)

func TestVersionedInspector(t *testing.T) {
	dir := t.TempDir()
	const mod = "github.com/Go-Forms/GoForms"
	for _, tc := range []struct {
		text string
		want bool
	}{
		{"require " + mod + " v0.4.0", false},
		{"require (\n " + mod + " v0.4.2 // indirect\n)", false},
		{"require " + mod + " v0.5.0", true},
		{"require " + mod + " v0.12.0", true},
		{"require " + mod + " v1.0.0", true},
		{"require " + mod + " v0.5.0\nreplace " + mod + " => " + mod + " v0.4.0", false},
		{"require " + mod + " v0.0.0\nreplace " + mod + " => ./local", false},
	} {
		if err := os.WriteFile(filepath.Join(dir, "go.mod"), []byte("module example.org/demo\n"+tc.text+"\n"), 0644); err != nil {
			t.Fatal(err)
		}
		file := filepath.Join(dir, "MainForm-designer.go")
		if err := os.WriteFile(file, []byte(designerFixture), 0644); err != nil {
			t.Fatal(err)
		}
		initial, err := readForm(file, sessionRequest{Command: "open"})
		if err != nil {
			t.Fatal(err)
		}
		c := initial.(initialState).Catalog
		for _, got := range []bool{
			c["Form"].Kinds["acceptButton"] != "", c["Form"].Setters["SetKeyPreview"] != "",
			slices.Contains(c["Form"].Events, "PreviewKeyPress"),
			c["Form"].EventArgs["KeyPress"] != "",
			c["BindingSource"].Descriptions["DataError"] != "",
			slices.Contains(c["BindingSource"].Events, "ItemChanged"),
		} {
			if got != tc.want {
				t.Errorf("%s got %t", tc.text, got)
			}
		}
		if !slices.Contains(c["Form"].Events, "KeyDown") || !slices.Contains(c["Button"].Events, "KeyPress") {
			t.Errorf("hid a supported event in %s", tc.text)
		}
	}
	if err := os.Mkdir(filepath.Join(dir, "local"), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "local", "form_keys.go"), []byte("package goforms\n"), 0644); err != nil {
		t.Fatal(err)
	}
	if !supportsFormKeys(dir) {
		t.Fatal("local checkout not detected")
	}
	if !slices.Contains(editorCatalog()["Form"].Events, "PreviewKeyDown") || formDesc.Setters["SetAcceptButton"] != "acceptButton" {
		t.Fatal("global catalogue changed")
	}
}

func TestDialogButtonReferences(t *testing.T) {
	file := writeFixture(t, designerFixture)
	add := func(id string) Op { return Op{Op: "add", Type: "Button", ID: id, W: 80, H: 30} }
	set := func(name, value string) Op { return Op{Op: "setProp", Prop: name, Value: value} }
	model, text := mustApply(t, file, add("btnOK"), set("acceptButton", "btnOK"), set("cancelButton", "btnOK"),
		add("btnLater"), set("acceptButton", "btnLater"), set("keyPreview", "true"))
	if model.FormProps["acceptButton"] != "btnLater" || model.FormProps["cancelButton"] != "btnOK" || model.FormProps["keyPreview"] != "true" {
		t.Fatalf("properties missing: %v", model.FormProps)
	}
	if strings.Count(text, "SetAcceptButton(") != 1 || strings.Index(text, "mf.SetAcceptButton(mf.btnLater)") < strings.Index(text, "mf.btnLater = goforms.NewButton(") {
		t.Fatal(text)
	}
	if _, err := applyOps(file, []Op{set("acceptButton", "lblWelcome")}); err == nil {
		t.Error("allowed a label as a button")
	}
	model, text = mustApply(t, file, Op{Op: "rename", ID: "btnLater", Value: "btnApply"})
	if model.FormProps["acceptButton"] != "btnApply" || strings.Contains(text, "btnLater") {
		t.Fatal(text)
	}
	model, text = mustApply(t, file, Op{Op: "remove", ID: "btnApply"})
	if model.FormProps["acceptButton"] != "" || strings.Contains(text, "btnApply") || model.FormProps["cancelButton"] != "btnOK" {
		t.Fatal(text)
	}
	_, text = mustApply(t, file, Op{Op: "resetProp", Prop: "cancelButton"})
	if strings.Contains(text, "SetCancelButton") {
		t.Fatal(text)
	}
}

func TestCustomDialogButtonExpressionSurvivesEdits(t *testing.T) {
	src := strings.Replace(designerFixture, "mf.SetClientSize", "mf.SetAcceptButton(other.lblWelcome)\n\tmf.SetClientSize", 1)
	file := writeFixture(t, src)
	_, text := mustApply(t, file, Op{Op: "remove", ID: "lblWelcome"})
	if !strings.Contains(text, "mf.SetAcceptButton(other.lblWelcome)") {
		t.Fatal(text)
	}
}
