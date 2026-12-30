package mainform

import (
	"fmt"
	"runtime"

	goforms "github.com/Go-Forms/GoForms"
)

var csvFilter = goforms.FileDialogFilter{Description: "CSV", Extensions: []string{".csv"}}

func (f *MainForm) btnOpen_Click(any, goforms.MouseEventArgs) {
	if !f.changed {
		f.open()
		return
	}
	goforms.ShowMessageBox(f.Form, "Replace the list without saving changes to CSV?", "Open file",
		goforms.MessageBoxYesNo, goforms.MessageBoxQuestion, func(r goforms.DialogResult) {
			if r == goforms.DialogYes {
				f.open()
			}
		})
}

func (f *MainForm) open() {
	file := goforms.NewOpenFileDialog()
	file.Title = "Open participant list"
	file.Filter = csvFilter
	file.Show(f.Form, func(_ string, ok bool) {
		if !ok {
			return
		}
		f.busy(true)
		f.status.SetText("Reading CSV…")
		go func() {
			data, err := file.ReadAll()
			var rows roster
			if err == nil {
				rows, err = readCSV(data)
			}
			f.BeginInvoke(func() {
				f.busy(false)
				if err != nil {
					f.showError("Cannot open the list", err)
					return
				}
				f.rows, f.changed = rows, false
				f.reload(0, true)
				f.status.SetText(fmt.Sprintf("Records loaded — %d", len(rows)))
			})
		}()
	})
}

func (f *MainForm) btnExport_Click(any, goforms.MouseEventArgs) {
	// Export the whole list, even if the table shows only filtered rows.
	data, err := writeCSV(f.rows)
	if err != nil {
		f.showError("Cannot prepare CSV", err)
		return
	}
	file := goforms.NewSaveFileDialog()
	file.Title = "Save participant list"
	file.Filter = csvFilter
	file.DefaultFileName = "participants.csv"
	file.Show(f.Form, func(_ string, ok bool) {
		if !ok {
			return
		}
		f.busy(true)
		f.status.SetText("Writing CSV…")
		file.WriteAllAsync(data, func(err error) {
			f.busy(false)
			if err != nil {
				f.showError("Cannot save CSV", err)
				return
			}
			f.changed = false
			if runtime.GOOS == "js" {
				f.status.SetText("Sent CSV to the browser. Check the saved file.")
			} else {
				f.status.SetText(fmt.Sprintf("Records saved to CSV — %d", len(f.rows)))
			}
		})
	})
}

func (f *MainForm) busy(active bool) {
	f.loading = active
	f.card.SetEnabled(!active)
	f.grid.SetEnabled(!active)
	f.btnOpen.SetEnabled(!active)
	f.btnExport.SetEnabled(!active)
	f.btnNew.SetEnabled(!active)
	f.search.SetEnabled(!active)
	f.sortBy.SetEnabled(!active)
}

func (f *MainForm) showError(title string, err error) {
	f.status.SetText(title)
	goforms.ShowMessageBox(f.Form, err.Error(), title, goforms.MessageBoxOK, goforms.MessageBoxError, nil)
}
