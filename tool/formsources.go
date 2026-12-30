package main

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"strings"
)

// A form can have handlers in several files of its package. Only parse these
// on a rename or when wiring an event, never during a move or a resize.
type formSource struct {
	file      *sourceChange
	fset      *token.FileSet
	methods   []*ast.FuncDecl
	generated bool
}

func receiverIs(fd *ast.FuncDecl, typ string) bool {
	if fd.Recv == nil || len(fd.Recv.List) != 1 {
		return false
	}
	x := fd.Recv.List[0].Type
	if star, ok := x.(*ast.StarExpr); ok {
		x = star.X
	}
	id, ok := x.(*ast.Ident)
	return ok && id.Name == typ
}

func (b sourceBatch) formSources(designer, typ string) ([]formSource, error) {
	dir := filepath.Dir(designer)
	pkg, err := packageNameOf(designer)
	if err != nil {
		return nil, err
	}
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	var result []formSource
	visited := map[string]bool{}
	add := func(filename string) error {
		p := filepath.Join(dir, filename)
		visited[p] = true
		if p == designer || !strings.HasSuffix(filename, ".go") || strings.HasSuffix(filename, "_test.go") ||
			strings.HasSuffix(filename, "-designer.go") {
			return nil
		}
		file, err := b.open(p, false)
		if err != nil {
			return err
		}
		fset := token.NewFileSet()
		root, err := parser.ParseFile(fset, p, file.After, parser.ParseComments)
		if err != nil {
			return fmt.Errorf("parse %s: %w", p, err)
		}
		if root.Name.Name != pkg {
			return nil
		}
		src := formSource{file: file, fset: fset, generated: ast.IsGenerated(root)}
		for _, decl := range root.Decls {
			if fd, ok := decl.(*ast.FuncDecl); ok && receiverIs(fd, typ) {
				src.methods = append(src.methods, fd)
			}
		}
		result = append(result, src)
		return nil
	}
	for _, e := range entries {
		if !e.Type().IsRegular() {
			continue
		}
		if err := add(e.Name()); err != nil {
			return nil, err
		}
	}
	// A batch can create a code-behind and then add another method to it.
	for p := range b {
		if filepath.Dir(p) == dir && !visited[p] {
			if err := add(filepath.Base(p)); err != nil {
				return nil, err
			}
		}
	}
	return result, nil
}

// receiverSelectors limits a refactor to this receiver, including closures
// that capture it. A parameter or local with the same spelling is unrelated.
func receiverSelectors(fd *ast.FuncDecl, fset *token.FileSet, names map[string]string, edits []edit) []edit {
	if fd.Body == nil || len(fd.Recv.List[0].Names) != 1 {
		return edits
	}
	recv := fd.Recv.List[0].Names[0]
	if recv.Name == "_" {
		return edits
	}
	ast.Inspect(fd.Body, func(node ast.Node) bool {
		sel, ok := node.(*ast.SelectorExpr)
		if !ok {
			return true
		}
		name, ok := names[sel.Sel.Name]
		if !ok {
			return true
		}
		id, ok := sel.X.(*ast.Ident)
		if !ok || id.Name != recv.Name || id.Obj != recv.Obj {
			return true
		}
		edits = append(edits, edit{offset(fset, sel.Sel.Pos()), offset(fset, sel.Sel.End()), name})
		return true
	})
	return edits
}
