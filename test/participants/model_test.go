package mainform

import (
	"os"
	"slices"
	"strings"
	"testing"
)

func TestCSVLanguage(t *testing.T) {
	sample, err := os.ReadFile("participants.csv")
	if err != nil {
		t.Fatal(err)
	}
	header, _, _ := strings.Cut(string(sample), "\n")
	export, err := writeCSV(nil)
	if err != nil || strings.TrimSpace(strings.TrimPrefix(string(export), "\uFEFF")) != strings.TrimSpace(header) {
		t.Fatalf("CSV export header = %q, want %q (%v)", export, header, err)
	}
	for _, schema := range []string{"ID;Name;Team;Score", "Номер;Участник;Команда;Баллы"} {
		got, err := readCSV([]byte(schema + "\n7;Иван;Город;87\n"))
		if err != nil || len(got) != 1 || got[0].ID != 7 || got[0].Score != 87 {
			t.Fatalf("reading %s = %v, %v", schema, got, err)
		}
	}
}

func TestCSVRoundTrip(t *testing.T) {
	want := roster{{1, "Анна", "Вектор; С", 100}, {7, "Илья", "Клуб «Север»", 0}}
	data, err := writeCSV(want)
	if err != nil {
		t.Fatal(err)
	}
	for _, source := range []string{string(data), strings.TrimPrefix(string(data), "\uFEFF")} {
		got, err := readCSV([]byte(source))
		if err != nil || !slices.Equal(got, want) {
			t.Fatalf("CSV round trip = %v, %v", got, err)
		}
	}
}

func TestImportRejectsTheWholeFileOnAnyBadRow(t *testing.T) {
	for _, line := range []string{
		"1;Дубликат;Город;88", "2;;Школа;10", "0;Олег;Клуб;10", "2;Олег;Клуб;101",
		"2;Анна;;10", "2;Илья;Клуб;3.5", "2;Ира;Клуб", "2;Ира;Клуб;10;лишнее",
		"2;Ира;Клуб;\xff", "2;\"Ира\nВика\";Клуб;10", "строка",
	} {
		rows, err := readCSV([]byte("Номер;Участник;Команда;Баллы\n1;Иван;Город;87\n" + line))
		if err == nil || rows != nil {
			t.Errorf("%q left a partial result %v, %v", line, rows, err)
		}
	}
}

func TestFilterAndSortPreserveIDs(t *testing.T) {
	rows := roster{{1, "Анна", "Клуб", 17}, {2, "Юлия", "Школа", 95}, {4, "Лена", "Клуб", 99}}
	before := slices.Clone(rows)
	view := rows.sorted(1).filter(" КЛуб ", nil)
	if len(view) != 2 || view[0].ID != 4 || view[1].ID != 1 {
		t.Fatal(view)
	}
	view[0].Score = 72
	if !slices.Equal(rows, before) || rows.nextID() != 5 {
		t.Fatal("filter modified the original list or lost an ID")
	}
	rows[2].ID = 999999
	if rows.nextID() != 3 {
		t.Fatal("expected to use the first free number")
	}
}

func TestUnorderedCSVUsesDeclaredSortOrder(t *testing.T) {
	rows := roster{{20, "Юля", "Клуб", 50}, {3, "анна", "Старт", 81}, {1, "Борис", "Вектор", 81}}
	for order, want := range [][]int{{1, 3, 20}, {3, 1, 20}, {3, 1, 20}} {
		got := rows.sorted(order).filter("", nil)
		for i, id := range want {
			if got[i].ID != id {
				t.Fatalf("order %d returned %v, want IDs %v", order, got, want)
			}
		}
	}
	if rows[0].ID != 20 {
		t.Fatal("sorting modified the source")
	}
}

func TestSearchIndexReusesViewAndCannotChangeTheOriginal(t *testing.T) {
	rows := roster{{4, "Ёлка", "Север", 89}, {1, "Анна", "Запад", 40}, {7, "Ёлка", "Центр", 12}}
	idx := rows.sorted(2)
	view := idx.filter("", nil)
	before := &view[0]
	if view[0].ID != 1 || view[1].ID != 4 || view[2].ID != 7 {
		t.Fatalf("sort or ties: %v", view)
	}
	view = idx.filter("ёЛ", view)
	if len(view) != 2 || before != &view[0] || view[0].ID != 4 || view[1].ID != 7 {
		t.Fatalf("reused query: %v", view)
	}
	view[0].Team = "Юг"
	view = idx.filter(" север ", view)
	if len(view) != 1 || view[0].Team != "Север" || rows[0].Team != "Север" {
		t.Fatal("view wrote into the source")
	}
	if got := idx.filter("нет", view); len(got) != 0 {
		t.Fatal(got)
	}
}
