package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPlanDoesNotWriteOrTouchUnrelatedCode(t *testing.T) {
	file := writeFixture(t, designerFixture)
	pair := filepath.Join(filepath.Dir(file), "MainForm.go")
	testFile := filepath.Join(filepath.Dir(file), "other_test.go")
	if err := os.WriteFile(testFile, []byte("package mainform\n"), 0644); err != nil {
		t.Fatal(err)
	}
	req := actionRequest{
		Handlers: []handlerRequest{{"lblWelcome_Click", "MouseEventArgs"}, {"another", "none"}},
		Ops:      []Op{{Op: "setEvent", ID: "lblWelcome", Event: "Click", Handler: "lblWelcome_Click"}},
	}
	plan, err := planAction(file, req, true)
	if err != nil {
		t.Fatal(err)
	}
	if len(plan.Changes) != 2 || len(plan.Handlers) != 2 || plan.Handlers[0].File != pair {
		t.Fatalf("bad plan: %+v", plan)
	}
	if _, err := os.Stat(pair); !os.IsNotExist(err) {
		t.Fatal("plan wrote the code file")
	}
	if b, err := os.ReadFile(file); err != nil || string(b) != designerFixture {
		t.Fatal("plan changed the source")
	}
	if err := commitChanges(plan.Changes); err != nil {
		t.Fatal(err)
	}
	b, _ := os.ReadFile(pair)
	if !strings.Contains(string(b), "lblWelcome_Click(") || !strings.Contains(string(b), " another()") {
		t.Fatal(string(b))
	}
	repeat, err := planAction(file, req, true)
	if err != nil || len(repeat.Changes) != 0 {
		t.Fatalf("not idempotent: %v %+v", err, repeat)
	}
}

func TestFailedBatchKeepsBothFiles(t *testing.T) {
	logic := "package mainform\nfunc (mf *MainForm) count(){ mf.lblWelcome.SetText(\"ok\") }\n"
	file := writePair(t, designerFixture, logic)
	_, err := applyOps(file, []Op{{Op: "rename", ID: "lblWelcome", Value: "newLabel"}, {Op: "setBounds", ID: "missing"}})
	if err == nil {
		t.Fatal("expected invalid ID")
	}
	for p, want := range map[string]string{file: designerFixture, filepath.Join(filepath.Dir(file), "MainForm.go"): logic} {
		if b, err := os.ReadFile(p); err != nil || string(b) != want {
			t.Fatalf("failed action changed %s: %v", p, err)
		}
	}
}

func TestPlanRejectsStaleAction(t *testing.T) {
	file := writeFixture(t, designerFixture)
	plan, err := planAction(file, actionRequest{Ops: []Op{{Op: "setText", ID: "lblWelcome", Text: "After"}}}, true)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(file, []byte("external save"), 0644); err != nil {
		t.Fatal(err)
	}
	if err := commitChanges(plan.Changes); err == nil {
		t.Fatal("stale edit applied")
	}
	if b, _ := os.ReadFile(file); string(b) != "external save" {
		t.Fatal("lost external save")
	}
}

func BenchmarkKeyboardEdit(b *testing.B) {
	file := filepath.Join(b.TempDir(), "MainForm-designer.go")
	if err := os.WriteFile(file, []byte(designerFixture), 0644); err != nil {
		b.Fatal(err)
	}
	req := actionRequest{Ops: []Op{{Op: "setBounds", ID: "lblWelcome", X: 52, Y: 62, W: 300, H: 24}}}
	b.ReportAllocs()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if _, err := planAction(file, req, true); err != nil {
			b.Fatal(err)
		}
	}
}
