package main

import (
	"github.com/Go-Forms/GoForms"

	mainform "{{MODULE}}/Forms/MainForm"
)

func main() {
	goforms.NewApplication("{{APP_ID}}")
{{THEME_CALL}}
	goforms.Run(mainform.NewMainForm().Form)
}
