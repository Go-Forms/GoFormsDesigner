package mainform

import goforms "github.com/Go-Forms/GoForms"

// Keep control declarations and layout together, just as in a WinForms
// partial class. The event handlers and application state live in MainForm.go.
type MainForm struct {
	*goforms.Form
	state

	title     *goforms.Label
	btnNew    *goforms.Button
	btnOpen   *goforms.Button
	btnExport *goforms.Button
	search    *goforms.TextBox
	sortBy    *goforms.ComboBox
	grid      *goforms.DataGridView
	card      *goforms.GroupBox
	lblName   *goforms.Label
	name      *goforms.TextBox
	lblTeam   *goforms.Label
	team      *goforms.TextBox
	lblScore  *goforms.Label
	score     *goforms.TextBox
	btnSave   *goforms.Button
	btnReset  *goforms.Button
	btnDelete *goforms.Button
	status    *goforms.Label
	counter   *goforms.Label
}

func NewMainForm() *MainForm {
	f := &MainForm{Form: goforms.NewForm("Contest results", 940, 540)}
	f.initializeComponent()
	f.connect(initialRows())
	return f
}

func (f *MainForm) initializeComponent() {
	f.SetAutoScroll(true)
	f.SuspendLayout()
	defer f.ResumeLayout()

	f.title = goforms.NewLabel("Participants")
	f.title.SetFont(goforms.NewFont("", 24, true, false))
	f.title.SetBounds(18, 14, 288, 44)
	f.AddControl(f.title)

	f.btnNew = goforms.NewButton("New record")
	f.btnNew.SetBounds(428, 18, 146, 38)
	f.btnNew.SetAnchor(goforms.AnchorTop | goforms.AnchorRight)
	f.btnNew.Click.Handle(f.btnNew_Click)
	f.AddControl(f.btnNew)

	f.btnOpen = goforms.NewButton("Open CSV…")
	f.btnOpen.SetBounds(586, 18, 155, 38)
	f.btnOpen.SetAnchor(goforms.AnchorTop | goforms.AnchorRight)
	f.btnOpen.Click.Handle(f.btnOpen_Click)
	f.AddControl(f.btnOpen)

	f.btnExport = goforms.NewButton("Save CSV…")
	f.btnExport.SetBounds(753, 18, 167, 38)
	f.btnExport.SetAnchor(goforms.AnchorTop | goforms.AnchorRight)
	f.btnExport.Click.Handle(f.btnExport_Click)
	f.AddControl(f.btnExport)

	f.search = goforms.NewTextBox()
	f.search.SetBounds(20, 84, 346, 38)
	f.search.SetAnchor(goforms.AnchorLeft | goforms.AnchorTop | goforms.AnchorRight)
	f.search.SetPlaceholder("Find by name or team")
	f.search.TextChanged.Handle(f.filterChanged)
	f.AddControl(f.search)

	f.sortBy = goforms.NewComboBox("By ID", "Highest score first", "By name")
	f.sortBy.SetBounds(378, 84, 224, 38)
	f.sortBy.SetAnchor(goforms.AnchorTop | goforms.AnchorRight)
	f.sortBy.SetSelectedIndex(0)
	f.sortBy.SelectedIndexChanged.Handle(f.filterChanged)
	f.AddControl(f.sortBy)

	f.grid = goforms.NewDataGridView("No.", "Participant", "Team name", "Points")
	f.grid.BeginUpdate()
	f.grid.SetColumnDataPropertyName(0, "ID")
	f.grid.SetColumnWidth(0, 76)
	f.grid.SetColumnAlign(0, goforms.AlignCenter)
	f.grid.SetColumnDataPropertyName(1, "Name")
	f.grid.SetColumnSizeMode(1, goforms.SizeFill)
	f.grid.SetColumnDataPropertyName(2, "Team")
	f.grid.SetColumnSizeMode(2, goforms.SizeFill)
	f.grid.SetColumnDataPropertyName(3, "Score")
	f.grid.SetColumnWidth(3, 92)
	f.grid.SetColumnAlign(3, goforms.AlignRight)
	f.grid.SetBounds(20, 138, 582, 342)
	f.grid.SetAnchor(goforms.AnchorLeft | goforms.AnchorTop | goforms.AnchorRight | goforms.AnchorBottom)
	f.grid.SetRowHeight(36)
	f.grid.SetReadOnly(true)
	f.grid.EndUpdate()
	f.AddControl(f.grid)

	f.card = goforms.NewGroupBox("Participant details", 298, 404)
	f.card.SetBounds(622, 76, 298, 404)
	f.card.SetAnchor(goforms.AnchorTop | goforms.AnchorRight)
	f.AddControl(f.card)

	f.lblName = goforms.NewLabel("Participant")
	f.lblName.SetBounds(16, 30, 266, 24)
	f.card.AddControl(f.lblName)
	f.name = goforms.NewTextBox()
	f.name.SetBounds(16, 57, 266, 38)
	f.name.SetPlaceholder("Full name")
	f.card.AddControl(f.name)

	f.lblTeam = goforms.NewLabel("Team name")
	f.lblTeam.SetBounds(16, 108, 266, 24)
	f.card.AddControl(f.lblTeam)
	f.team = goforms.NewTextBox()
	f.team.SetBounds(16, 135, 266, 38)
	f.team.SetPlaceholder("Enter a team name")
	f.card.AddControl(f.team)

	f.lblScore = goforms.NewLabel("Score from 0 to 100")
	f.lblScore.SetBounds(16, 186, 266, 24)
	f.card.AddControl(f.lblScore)
	f.score = goforms.NewTextBox()
	f.score.SetBounds(16, 213, 266, 38)
	f.card.AddControl(f.score)

	f.btnSave = goforms.NewButton("Save")
	f.btnSave.SetBounds(16, 280, 130, 40)
	f.btnSave.Click.Handle(f.btnSave_Click)
	f.card.AddControl(f.btnSave)

	f.btnReset = goforms.NewButton("Cancel")
	f.btnReset.SetBounds(156, 280, 126, 40)
	f.btnReset.Click.Handle(f.btnReset_Click)
	f.card.AddControl(f.btnReset)

	f.btnDelete = goforms.NewButton("Delete record…")
	f.btnDelete.SetBounds(16, 342, 266, 40)
	f.btnDelete.Click.Handle(f.btnDelete_Click)
	f.card.AddControl(f.btnDelete)

	f.counter = goforms.NewLabel("")
	f.counter.SetBounds(20, 494, 234, 28)
	f.counter.SetAnchor(goforms.AnchorLeft | goforms.AnchorBottom)
	f.AddControl(f.counter)

	f.status = goforms.NewLabel("")
	f.status.SetBounds(260, 494, 660, 28)
	f.status.SetAlignment(goforms.AlignRight)
	f.status.SetAnchor(goforms.AnchorLeft | goforms.AnchorRight | goforms.AnchorBottom)
	f.AddControl(f.status)

	f.SetCancelButton(f.btnReset)
}
