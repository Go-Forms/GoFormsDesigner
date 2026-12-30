package mainform

import (
	"strings"
	"testing"

	"fyne.io/fyne/v2/test"
)

func TestParticipantWorkflow(t *testing.T) {
	app := test.NewApp()
	defer app.Quit()
	rows, err := readCSV(sample)
	if err != nil {
		t.Fatal(err)
	}
	f := NewMainForm()
	f.Show()
	defer func() {
		f.dirty, f.changed = false, false
		f.Close()
	}()

	f.busy(true)
	f.Close()
	if f.grid.Enabled() || f.btnExport.Enabled() || f.status.Text() == "" {
		t.Fatal("must not edit or close during a file transfer")
	}
	f.busy(false)
	if !f.grid.Enabled() || !f.btnExport.Enabled() {
		t.Fatal("did not release controls after transfer")
	}
	f.search.SetText(strings.ToLower(rows[2].Team))
	f.sortBy.SetSelectedIndex(1)
	if f.grid.RowCount() != 2 || f.grid.Cell(0, 0) != "3" || f.currentID != 3 {
		t.Fatalf("wrong selection after filter: %v, current %d", f.grid.Rows(), f.currentID)
	}
	f.grid.SelectCell(1, 1)
	f.score.SetText("105")
	f.btnSave.PerformClick()
	if f.rows[4].Score != 76 || !strings.Contains(f.status.Text(), "100") {
		t.Fatal("bad score updated the model or no feedback given")
	}
	f.grid.SelectCell(0, 1)
	if f.currentID != 5 || f.score.Text() != "105" || f.grid.SelectedRow() != 1 {
		t.Fatalf("lost an edit when switching rows: %d, %s, %d", f.currentID, f.score.Text(), f.grid.SelectedRow())
	}
	f.score.SetText("99")
	f.btnSave.PerformClick()
	if f.currentID != 5 || f.grid.SelectedRow() != 0 || f.grid.Cell(0, 3) != "99" || f.rows[4].Score != 99 {
		t.Fatalf("wrong row updated or lost selection: %d, %v", f.currentID, f.grid.Rows())
	}
	f.btnNew.PerformClick()
	f.name.SetText("Мария Котова")
	f.team.SetText("Старт")
	f.score.SetText("81")
	f.btnSave.PerformClick()
	if f.currentID != 9 || f.grid.RowCount() != 9 || f.search.Text() != "" || !f.changed {
		t.Fatalf("new record is invisible: %d, %v", f.currentID, f.grid.Rows())
	}
	f.name.SetText("Не сохранять")
	f.btnReset.PerformClick()
	if f.name.Text() != "Мария Котова" || f.dirty {
		t.Fatal("cancel failed")
	}
	f.remove(9)
	if len(f.rows) != len(rows) || f.rows.index(9) >= 0 {
		t.Fatal("delete failed")
	}
	f.search.SetText("нет такой команды")
	if f.currentID != 0 || f.name.Text() != "" || f.btnDelete.Enabled() {
		t.Fatal("empty result must not edit a hidden row")
	}
}
