package mainform

import "github.com/Go-Forms/GoForms"

// Keep layout here and event handlers in MainForm.go.
type MainForm struct {
	*goforms.Form
}

func NewMainForm() *MainForm {
	mf := &MainForm{Form: goforms.NewForm("{{APP_NAME}}", 500, 350)}
	mf.initializeComponent()
	return mf
}

func (mf *MainForm) initializeComponent() {
	mf.SetClientSize(500, 350)
	mf.CenterOnScreen()
}
