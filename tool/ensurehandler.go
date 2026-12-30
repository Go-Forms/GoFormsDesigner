package main

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"strconv"
	"strings"
)

// EnsureHandlerResult is ensure-handler's JSON output.
type EnsureHandlerResult struct {
	File           string `json:"file"`
	Method         string `json:"method"`
	Created        bool   `json:"created"`        // a new stub method was appended
	FileCreated    bool   `json:"fileCreated"`    // the target .go file itself was created
	AlreadyExisted bool   `json:"alreadyExisted"` // the method was already there - nothing changed
	Line           int    `json:"line"`           // 1-based line of the method (existing or newly created), for the editor to jump to
}

// noParams is the paramType that asks for a parameterless stub,
// `func (recv *T) name() { }`, which is what a ToolStrip button's `func()`
// callback needs. It is a sentinel word rather than the empty string so it
// survives being passed as a CLI argument on every platform.
const noParams = "none"

// ensureHandler makes sure a `func (recvVar *receiverType) method(sender any, e paramType) { }`
// stub exists somewhere sensible, per the fallback rule described in
// GoForms' README: prefer the designer file's hand-written counterpart
// (Foo-designer.go -> Foo.go); if that doesn't exist, reuse another .go file
// in the same directory that already declares the receiver type, or failing
// that the alphabetically first non-designer .go file; if the directory has
// no other .go file at all, create the counterpart file from scratch.
func ensureHandler(designerPath, receiverType, recvVar, method, paramType string) (*EnsureHandlerResult, error) {
	b := sourceBatch{}
	result, err := b.ensureHandler(designerPath, receiverType, recvVar, method, paramType)
	if err != nil {
		return nil, err
	}
	return result, commitChanges(b.changes())
}

func (b sourceBatch) ensureHandler(designerPath, receiverType, recvVar, method, paramType string) (*EnsureHandlerResult, error) {
	if !token.IsIdentifier(method) || method == "_" {
		return nil, fmt.Errorf("invalid Go method name %q", method)
	}
	sources, err := b.formSources(designerPath, receiverType)
	if err != nil {
		return nil, err
	}
	paired := strings.TrimSuffix(designerPath, "-designer.go") + ".go"
	var target *sourceChange
	for _, src := range sources {
		if !src.generated && (src.file.File == paired || (target == nil && len(src.methods) > 0)) {
			target = src.file
		}
		for _, fd := range src.methods {
			if fd.Name.Name == method {
				return &EnsureHandlerResult{File: src.file.File, Method: method, AlreadyExisted: true, Line: src.fset.Position(fd.Pos()).Line}, nil
			}
		}
	}
	// The existing fallback order is deterministic because ReadDir sorts by name.
	if target == nil {
		for _, src := range sources {
			if !src.generated {
				target = src.file
				break
			}
		}
	}
	if target == nil {
		target, err = b.open(paired, true)
		if err != nil {
			return nil, err
		}
		if target.Before != nil {
			return nil, fmt.Errorf("cannot write a handler to %s: generated or different package", paired)
		}
	}
	created := target.Before == nil && target.After == ""
	line, err := appendStub(target, created, designerPath, receiverType, recvVar, method, paramType)
	if err != nil {
		return nil, err
	}
	return &EnsureHandlerResult{File: target.File, Method: method, Created: true, FileCreated: created, Line: line}, nil
}

func appendStub(file *sourceChange, fileCreated bool, designerPath, receiverType, recvVar, method, paramType string) (int, error) {
	path := file.File
	if fileCreated {
		pkg, err := packageNameOf(designerPath)
		if err != nil {
			return 0, err
		}
		stub := stubText(recvVar, receiverType, method, qualify(paramType, goformsPkg))
		content := "package " + pkg + "\n"
		if strings.Contains(stub, goformsPkg+".") {
			content += fmt.Sprintf("\nimport %q\n", goformsImportPath)
		}
		content += stub
		file.After = content
		line := strings.Count(content, "\n") - strings.Count(stub, "\n") + 2
		return line, nil
	}

	existing := file.After

	// The catalog names argument types bare ("MouseEventArgs"), because that
	// is also how the property panel labels them. A stub has to spell the
	// package out, under whatever name this particular file imports goforms
	// as - and if it does not import it yet, the import has to be added in
	// the same write, or the stub arrives in a file that no longer compiles.
	alias, imported := goformsAlias(path, existing)
	if !imported {
		alias = goformsPkg
	}
	stub := stubText(recvVar, receiverType, method, qualify(paramType, alias))

	newContent := existing
	if !strings.HasSuffix(newContent, "\n") {
		newContent += "\n"
	}
	if !imported && strings.Contains(stub, alias+".") {
		added, err := withGoformsImport(newContent)
		if err != nil {
			return 0, fmt.Errorf("add the goforms import to %s: %w", path, err)
		}
		newContent = added
	}
	line := strings.Count(newContent, "\n") + 2
	newContent += stub
	file.After = newContent
	return line, nil
}

const (
	// goformsImportPath is what a new stub's import line is written as.
	goformsImportPath = "github.com/Go-Forms/GoForms"
	// goformsPkg is the package name that path binds, and the one generated
	// code spells - `goforms.NewButton(...)` - regardless of the path.
	goformsPkg = "goforms"
	// legacyImportPath is the module path from before the framework was
	// published. Projects still on it are recognized, so a stub added to one
	// uses the import it already has instead of adding a second, conflicting
	// one for the same package.
	legacyImportPath = "goforms"
)

// stubText renders the empty handler method.
//
// A ToolStrip button's callback is a bare `func()`, not the (sender, e) shape
// every semantic event uses, so noParams drops the parameter list entirely -
// generating the wrong signature would produce a stub that does not compile
// against the call wiring it up.
func stubText(recvVar, receiverType, method, paramType string) string {
	sender, args := "sender", "e"
	if recvVar == sender {
		sender = "source"
	}
	if recvVar == args {
		args = "args"
	}
	params := fmt.Sprintf("%s any, %s %s", sender, args, paramType)
	if paramType == noParams {
		params = ""
	}
	return fmt.Sprintf("\nfunc (%s *%s) %s(%s) {\n\t\n}\n", recvVar, receiverType, method, params)
}

// qualify puts pkg in front of an unqualified event-argument type. A type
// that already names its package, and the noParams sentinel, pass through.
func qualify(paramType, pkg string) string {
	if paramType == noParams || paramType == "" {
		return paramType
	}
	pointer := ""
	if strings.HasPrefix(paramType, "*") {
		pointer, paramType = "*", paramType[1:]
	}
	paramType = strings.TrimPrefix(paramType, goformsPkg+".")
	if strings.Contains(paramType, ".") || pkg == "." {
		return pointer + paramType
	}
	return pointer + pkg + "." + paramType
}

// goformsAlias reports the name path refers to the goforms package by, and
// whether it imports it at all. A file importing it under an alias gets stubs
// spelled with that alias rather than a second, conflicting import, and the
// pre-publication module path counts as an import too - a project still on it
// is a working project, not one to add a duplicate import to.
func goformsAlias(path, source string) (string, bool) {
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, path, source, parser.ImportsOnly)
	if err != nil {
		return "", false
	}
	for _, imp := range f.Imports {
		p, err := strconv.Unquote(imp.Path.Value)
		if err != nil || (p != goformsImportPath && p != legacyImportPath) {
			continue
		}
		if imp.Name != nil {
			return imp.Name.Name, true
		}
		return goformsPkg, true
	}
	return "", false
}

// withGoformsImport returns src with the goforms import added, joining an
// existing import block or opening one after the package clause.
func withGoformsImport(src string) (string, error) {
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, "", src, parser.ParseComments)
	if err != nil {
		return "", err
	}
	for _, decl := range f.Decls {
		gd, ok := decl.(*ast.GenDecl)
		if !ok || gd.Tok != token.IMPORT {
			continue
		}
		if gd.Lparen.IsValid() {
			at := fset.Position(gd.Lparen).Offset + 1
			return src[:at] + "\n\t" + strconv.Quote(goformsImportPath) + src[at:], nil
		}
		// A single unparenthesized import: widen it into a block so the new
		// path can join it.
		start := fset.Position(gd.Pos()).Offset
		end := fset.Position(gd.End()).Offset
		block := fmt.Sprintf("import (\n\t%s\n\t%s\n)", src[start+len("import "):end], strconv.Quote(goformsImportPath))
		return src[:start] + block + src[end:], nil
	}
	at := fset.Position(f.Name.End()).Offset
	return src[:at] + "\n\nimport " + strconv.Quote(goformsImportPath) + src[at:], nil
}

func packageNameOf(path string) (string, error) {
	fset := token.NewFileSet()
	f, err := parser.ParseFile(fset, path, nil, parser.PackageClauseOnly)
	if err != nil {
		return "", fmt.Errorf("parse package clause of %s: %w", path, err)
	}
	return f.Name.Name, nil
}
