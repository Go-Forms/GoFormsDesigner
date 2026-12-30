package main

import "testing"

func TestFormDoesNotInheritControlEvents(t *testing.T) {
	want := map[string]string{
		"Load": "EventArgs", "Shown": "EventArgs", "Closing": "*CancelEventArgs",
		"Closed": "EventArgs", "Resize": "EventArgs", "KeyDown": "KeyEventArgs",
		"KeyPress": "KeyPressEventArgs", "PreviewKeyPress": "*KeyPressEventArgs", "PreviewKeyDown": "*KeyEventArgs",
	}
	if got := allEventsFor(formDesc); len(got) != len(want) {
		t.Fatalf("unexpected form events %v", got)
	}
	for name, arg := range want {
		if got, ok := eventArgType(formDesc, name); !ok || got != arg {
			t.Errorf("%s emitted %q, want %q", name, got, arg)
		}
	}
	for _, name := range []string{"MouseDown", "DoubleClick", "Click", "KeyUp", "VisibleChanged"} {
		if _, ok := eventArgType(formDesc, name); ok {
			t.Errorf("Form does not provide %s", name)
		}
		if _, ok := eventArgType(catalog["Button"], name); !ok {
			t.Errorf("Button should keep %s", name)
		}
	}
}
