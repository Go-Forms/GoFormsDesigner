# {{APP_NAME}}

## Две формы

Введите имя и нажмите **Enter**. Кнопка приветствия назначена через `SetAcceptButton`. Затем откройте **О программе**. В `Forms/MainForm/MainForm.go` метод `showAbout` получает ответ через `ShowDialogAsync`. Обработчики кнопки и команды меню вызывают один метод.

В обработчике `MainForm_Load` запускается таймер. При закрытии окна `MainForm_Closing` останавливает его. Для практики добавьте кнопку, которая обнуляет индикатор выполнения.

## Сборка и справка

Для настольного окна нужны Go 1.23 или новее и зависимости Fyne для вашей системы. Выполните в папке проекта

```sh
go mod download
go run .
```

Редактируйте форму в `Forms/MainForm/MainForm-designer.go`, а обработчики в `Forms/MainForm/MainForm.go`. Для перехода к коду нажмите **F7**, для возврата к форме — **Shift+F7**. Чтобы открыть справку по элементу, выберите его и нажмите **Alt+F1**.

[Документация GoForms](https://go-forms.github.io/GoForms/ru/reference.html) · [Подготовка к работе без сети](https://go-forms.github.io/GoForms/ru/reference.html#offline)
