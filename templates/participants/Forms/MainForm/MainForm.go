package mainform

import (
	"fmt"
	"slices"
	"strconv"
	"strings"

	goforms "github.com/Go-Forms/GoForms"
)

type state struct {
	rows       roster // All records, including those hidden by search.
	view       roster // Only the rows currently in the grid.
	source     *goforms.BindingSource
	searchRows searchIndex

	currentID int // Zero means a new record.
	updating  bool
	dirty     bool
	changed   bool
	closing   bool
	loading   bool
}

func (f *MainForm) connect(rows roster) {
	f.rows = slices.Clone(rows)
	f.source = goforms.NewBindingSource()
	f.source.SetDataSource(&f.view)
	f.grid.SetDataSource(f.source)
	f.grid.SelectionChanged.Handle(f.grid_SelectionChanged)
	for _, field := range []*goforms.TextBox{f.name, f.team, f.score} {
		field.TextChanged.Handle(f.fieldChanged)
		field.GotFocus.Handle(func(any, goforms.EventArgs) { f.SetAcceptButton(f.btnSave) })
	}
	f.search.GotFocus.Handle(func(any, goforms.EventArgs) { f.SetAcceptButton(nil) })
	f.Shown.Handle(func(any, goforms.EventArgs) { f.search.Focus() })
	f.Closing.Handle(f.MainForm_Closing)
	f.reload(0, false)
}

// Rebuild the index whenever the underlying slice or sort order changes.
func (f *MainForm) reload(wanted int, reveal bool) {
	f.searchRows = f.rows.sorted(f.sortBy.SelectedIndex())
	f.refresh(wanted, reveal)
}

// Restore the selected ID after filtering. Wait until the binding is
// current before loading its card.
func (f *MainForm) refresh(wanted int, reveal bool) {
	f.updating = true
	defer func() { f.updating = false }()
	if reveal {
		f.search.Clear()
	}
	f.view = f.searchRows.filter(f.search.Text(), f.view)
	index := max(0, f.view.index(wanted))
	// A new position scrolls into view automatically. A repeated
	// selection may have been scrolled off screen by hand.
	samePosition := f.grid.SelectedRow() == index
	f.source.ResetBindingsAt(index)
	if len(f.view) > 0 {
		f.grid.SelectCell(index, 1)
		if samePosition {
			f.grid.ScrollToRow(index)
		}
		f.showCard(f.view[index])
	} else {
		f.grid.ClearSelection()
		f.showCard(participant{})
	}
	f.counter.SetText(fmt.Sprintf("Showing %d of %d", len(f.view), len(f.rows)))
}

func (f *MainForm) filterChanged(sender any, _ goforms.EventArgs) {
	if f.updating || f.dirty {
		return
	}
	if sender == f.sortBy {
		f.reload(f.currentID, false)
		return
	}
	f.refresh(f.currentID, false)
}

func (f *MainForm) grid_SelectionChanged(_ any, e goforms.GridCellEventArgs) {
	if f.loading || f.updating || e.Row < 0 || e.Row >= len(f.view) {
		return
	}
	f.updating = true
	defer func() { f.updating = false }()
	if f.dirty {
		if i := f.view.index(f.currentID); i >= 0 {
			f.grid.SelectCell(i, 1)
		} else {
			f.grid.ClearSelection()
		}
		f.status.SetText("Save or cancel your changes first")
		return
	}
	f.showCard(f.view[e.Row])
}

func (f *MainForm) showCard(p participant) {
	f.currentID = p.ID
	f.name.SetText(p.Name)
	f.team.SetText(p.Team)
	f.score.SetText(strconv.Itoa(p.Score))
	if p.ID == 0 {
		f.card.SetText("New participant")
		f.btnSave.SetText("Add")
	} else {
		f.card.SetText(fmt.Sprintf("Participant #%d", p.ID))
		f.btnSave.SetText("Save")
	}
	f.setDirty(false)
	f.status.SetText("")
}

func (f *MainForm) setDirty(dirty bool) {
	f.dirty = dirty
	f.search.SetEnabled(!dirty)
	f.sortBy.SetEnabled(!dirty)
	f.btnNew.SetEnabled(!dirty)
	f.btnOpen.SetEnabled(!dirty)
	f.btnExport.SetEnabled(!dirty)
	f.btnDelete.SetEnabled(!dirty && f.currentID != 0)
	f.btnSave.SetEnabled(dirty || f.currentID == 0)
	f.btnReset.SetEnabled(dirty || f.currentID == 0)
}

func (f *MainForm) fieldChanged(any, goforms.EventArgs) {
	if f.updating {
		return
	}
	if !f.dirty {
		f.setDirty(true)
	}
	f.status.SetText("Enter to save, Esc to cancel")
}

func (f *MainForm) btnNew_Click(any, goforms.MouseEventArgs) {
	f.updating = true
	f.grid.ClearSelection()
	f.showCard(participant{})
	f.updating = false
	f.name.Focus()
}

func (f *MainForm) btnSave_Click(any, goforms.MouseEventArgs) {
	id := f.currentID
	if id == 0 {
		id = f.rows.nextID()
	}
	p, err := parseEntry(id, f.name.Text(), f.team.Text(), f.score.Text())
	if err != nil {
		f.status.SetText("Check your entry. " + err.Error())
		switch {
		case strings.TrimSpace(f.name.Text()) == "":
			f.name.Focus()
		case strings.TrimSpace(f.team.Text()) == "":
			f.team.Focus()
		default:
			f.score.Focus()
			f.score.SelectAll()
		}
		return
	}
	if i := f.rows.index(id); i >= 0 {
		f.rows[i] = p
	} else {
		f.rows = append(f.rows, p)
	}
	f.changed = true
	// Clear a filter only when it would hide the saved record.
	f.reload(id, !indexParticipant(&p).matches(strings.ToLower(strings.TrimSpace(f.search.Text()))))
	f.status.SetText("Record saved in memory. Click Save CSV… to write the file.")
}

func (f *MainForm) btnReset_Click(any, goforms.MouseEventArgs) {
	f.refresh(f.currentID, false)
	f.search.Focus()
}

func (f *MainForm) btnDelete_Click(any, goforms.MouseEventArgs) {
	id := f.currentID
	if i := f.rows.index(id); i >= 0 {
		goforms.ShowMessageBox(f.Form, "Delete the record for “"+f.rows[i].Name+"”?", "Delete record",
			goforms.MessageBoxYesNo, goforms.MessageBoxQuestion, func(r goforms.DialogResult) {
				if r == goforms.DialogYes {
					f.remove(id)
				}
			})
	}
}

func (f *MainForm) remove(id int) {
	index := f.rows.index(id)
	if index < 0 {
		return
	}
	f.rows = slices.Delete(f.rows, index, index+1)
	f.changed = true
	f.reload(0, false)
	f.status.SetText("Record deleted")
}

func (f *MainForm) MainForm_Closing(_ any, e *goforms.CancelEventArgs) {
	if f.loading {
		e.Cancel = true
		f.status.SetText("Please wait for the file operation to finish")
		return
	}
	if !f.dirty && !f.changed {
		return
	}
	e.Cancel = true
	if f.closing {
		return
	}
	f.closing = true
	goforms.ShowMessageBox(f.Form, "Close without saving the changes to CSV?", "Exit",
		goforms.MessageBoxYesNo, goforms.MessageBoxQuestion, func(r goforms.DialogResult) {
			f.closing = false
			if r == goforms.DialogYes {
				f.dirty, f.changed = false, false
				f.Close()
			}
		})
}
