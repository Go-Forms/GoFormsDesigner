package mainform

import (
	_ "embed"

	"github.com/Go-Forms/GoForms"
)

//go:embed resources/Logo.png
var picLogoImage []byte

// Keep layout here and event handlers in MainForm.go.
type MainForm struct {
	*goforms.Form

	lblGreeting *goforms.Label
	lblName     *goforms.Label
	txtName     *goforms.TextBox
	btnGreet    *goforms.Button
	btnAbout    *goforms.Button

	grpOptions   *goforms.GroupBox
	chkSubscribe *goforms.CheckBox
	radioLight   *goforms.RadioButton
	radioDark    *goforms.RadioButton
	radioSystem  *goforms.RadioButton
	themeGroup   *goforms.RadioButtonGroup

	cmbCountry *goforms.ComboBox
	lstFruits  *goforms.ListBox

	pnlInfo     *goforms.Panel
	picLogo     *goforms.PictureBox
	progressBar *goforms.ProgressBar

	lblClock *goforms.Label
	clock    *goforms.Timer

	mainMenu  *goforms.MenuStrip
	fruitMenu *goforms.ContextMenu

	progressValue int
}

// NewMainForm mirrors `new MainForm()` — allocate, then InitializeComponent.
func NewMainForm() *MainForm {
	mf := &MainForm{Form: goforms.NewForm("{{MODULE}} - Main Form", 640, 384)}
	mf.initializeComponent()
	return mf
}

// initializeComponent mirrors the WinForms designer's InitializeComponent():
// pure layout, no business logic.
func (mf *MainForm) initializeComponent() {
	mf.SetClientSize(640, 384)
	mf.CenterOnScreen()

	mf.lblGreeting = goforms.NewLabel("Hello!")
	mf.lblGreeting.SetBounds(20, 14, 460, 32)
	mf.lblGreeting.SetFont(goforms.NewFont("", 18, true, false))
	mf.AddControl(mf.lblGreeting)

	mf.lblName = goforms.NewLabel("Name:")
	mf.lblName.SetBounds(20, 56, 50, 24)
	mf.AddControl(mf.lblName)

	mf.txtName = goforms.NewTextBox()
	mf.txtName.SetBounds(80, 52, 272, 32)
	mf.txtName.SetPlaceholder("your name")
	mf.AddControl(mf.txtName)

	mf.btnGreet = goforms.NewButton("Greet")
	mf.btnGreet.SetBounds(364, 52, 124, 32)
	mf.btnGreet.Click.Handle(mf.btnGreet_Click)
	mf.AddControl(mf.btnGreet)

	mf.btnAbout = goforms.NewButton("About...")
	mf.btnAbout.SetBounds(500, 52, 120, 32)
	mf.btnAbout.Click.Handle(mf.btnAbout_Click)
	mf.AddControl(mf.btnAbout)

	// GroupBox with children positioned RELATIVE to the group box, not the form.
	mf.grpOptions = goforms.NewGroupBox("Options", 310, 166)
	mf.grpOptions.SetBounds(20, 100, 310, 166)
	mf.AddControl(mf.grpOptions)

	mf.chkSubscribe = goforms.NewCheckBox("Subscribe to newsletter")
	mf.chkSubscribe.SetBounds(14, 26, 278, 26)
	mf.chkSubscribe.CheckedChanged.Handle(mf.chkSubscribe_CheckedChanged)
	mf.grpOptions.AddControl(mf.chkSubscribe)

	mf.themeGroup = goforms.NewRadioButtonGroup()

	mf.radioLight = goforms.NewRadioButton("Light")
	mf.radioLight.SetBounds(14, 64, 86, 24)
	mf.radioLight.CheckedChanged.Handle(mf.radioTheme_CheckedChanged)
	mf.themeGroup.Add(mf.radioLight)
	mf.grpOptions.AddControl(mf.radioLight)

	mf.radioDark = goforms.NewRadioButton("Dark")
	mf.radioDark.SetBounds(104, 64, 88, 24)
	mf.radioDark.CheckedChanged.Handle(mf.radioTheme_CheckedChanged)
	mf.themeGroup.Add(mf.radioDark)
	mf.grpOptions.AddControl(mf.radioDark)

	mf.radioSystem = goforms.NewRadioButton("System")
	mf.radioSystem.SetBounds(194, 64, 108, 24)
	mf.radioSystem.CheckedChanged.Handle(mf.radioTheme_CheckedChanged)
	mf.themeGroup.Add(mf.radioSystem)
	mf.grpOptions.AddControl(mf.radioSystem)
	mf.radioLight.SetChecked(true)

	mf.cmbCountry = goforms.NewComboBox("USA", "Russia", "Germany", "Japan", "Brazil")
	mf.cmbCountry.SetBounds(14, 106, 280, 32)
	mf.cmbCountry.SetPlaceholder("Country")
	mf.grpOptions.AddControl(mf.cmbCountry)

	mf.fruitMenu = goforms.NewContextMenu(
		goforms.NewMenuItem("Remove selected").OnClick(mf.ctxRemoveFruit_Click),
		goforms.NewMenuItem("Clear all").OnClick(mf.ctxClearFruit_Click),
	)

	mf.lstFruits = goforms.NewListBox("Apple", "Banana", "Cherry", "Dragonfruit", "Elderberry")
	mf.lstFruits.SetBounds(350, 100, 270, 166)
	mf.lstFruits.SetContextMenu(mf.fruitMenu)
	mf.AddControl(mf.lstFruits)

	mf.pnlInfo = goforms.NewPanel(600, 78)
	mf.pnlInfo.SetBounds(20, 284, 600, 78)
	mf.AddControl(mf.pnlInfo)

	mf.picLogo = goforms.NewPictureBox(50, 50)
	mf.picLogo.SetBounds(16, 14, 50, 50)
	mf.picLogo.LoadBytes("Logo.png", picLogoImage)
	mf.pnlInfo.AddControl(mf.picLogo)

	mf.progressBar = goforms.NewProgressBar()
	mf.progressBar.SetBounds(86, 27, 496, 24)
	mf.progressBar.SetRange(0, 100)
	mf.progressBar.SetValue(30)
	mf.pnlInfo.AddControl(mf.progressBar)

	mf.lblClock = goforms.NewLabel("00:00:00")
	mf.lblClock.SetBounds(524, 18, 96, 24)
	mf.AddControl(mf.lblClock)

	mf.clock = goforms.NewTimer(1000)
	mf.clock.Tick.Handle(mf.clock_Tick)

	mf.mainMenu = goforms.NewMenuStrip(
		goforms.NewTopMenu("File", goforms.NewMenuItem("Exit").OnClick(mf.menuExit_Click)),
		goforms.NewTopMenu("Help", goforms.NewMenuItem("About").OnClick(mf.menuAbout_Click)),
	)
	mf.SetMainMenu(mf.mainMenu)

	mf.SetAcceptButton(mf.btnGreet)
	mf.Load.Handle(mf.MainForm_Load)
	mf.Closing.Handle(mf.MainForm_Closing)
}
