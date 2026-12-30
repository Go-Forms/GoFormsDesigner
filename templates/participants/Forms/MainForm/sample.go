package mainform

import _ "embed"

//go:embed participants.csv
var sample []byte

// The sample is part of the application. Editing a record never changes
// this file. Use the export button to save a new CSV.
func initialRows() roster {
	rows, err := readCSV(sample)
	if err != nil {
		panic(err)
	}
	return rows
}
