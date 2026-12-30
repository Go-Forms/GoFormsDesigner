# GoForms Designer

Конструктор окон на Go для VS Code с привычным управлением из Windows Forms. Перетащите элементы на форму, задайте свойства и дважды щёлкните кнопку, чтобы открыть обработчик. Макет и логика приложения хранятся в обычных файлах Go.

[Руководство и справочник](https://github.com/Go-Forms/GoFormsDesigner/blob/main/docs/designer.ru.md) · [Документация GoForms](https://go-forms.github.io/GoForms/ru/reference.html) · [English guide and reference](https://github.com/Go-Forms/GoFormsDesigner/blob/main/docs/designer.md)

![GoForms Designer. Панель элементов слева, форма в центре, свойства и структура справа](https://raw.githubusercontent.com/Go-Forms/GoFormsDesigner/main/images/designer-ru.jpg)

## Первая программа

Понадобятся VS Code 1.85 или новее и Go 1.23 или новее. Для настольного окна установите зависимости Fyne для вашей системы, включая компилятор C. Для запуска в браузере достаточно Go и загруженных модулей проекта.

1. Нажмите **Ctrl+Shift+P**, введите **GoForms** и выберите **Быстрый старт** (Quick Start). Укажите папку и имя проекта.
2. Под пустой формой нажмите **Добавить поле и кнопку**. Выберите кнопку и в свойстве **Текст** напишите «Поздороваться».
3. Дважды щёлкните кнопку. В открывшемся обработчике `button1_Click` добавьте строку.

```go
mf.textBox1.SetText("Привет!")
```

4. Сохраните файл через **Ctrl+S**. Нажмите **Shift+F7**, затем **Запуск**. Нажмите «Поздороваться» в работающем окне. В поле появится приветствие.

Откройте **Создать проект…** для выбора шаблона. Доступны пустая форма, готовый пример с двумя окнами, участники соревнования, приложение для браузера и приложение Android. В новых проектах используется [GoForms v0.5.0](https://github.com/Go-Forms/GoForms/releases/tag/v0.5.0).

## Быстрая работа с формой

| Действие | Как сделать |
| --- | --- |
| Добавить кнопку без мыши | **Alt+1**, введите «кнопка» или `Button`, нажмите **Enter** |
| Найти свойство или событие | **Alt+2** для свойств, **Alt+3** для событий |
| Посмотреть пример | Выберите элемент и нажмите **Alt+F1**. Руководство и справочник входят в расширение |
| Изменить имя поля в Go | **F2**. Надпись в приложении меняется отдельно в свойстве **Текст** |
| Открыть код и вернуться | **F7** и **Shift+F7** |
| Сделать копию, отменить или повторить действие | **Ctrl+D**, **Ctrl+Z**, **Ctrl+Y** |
| Сдвинуть или изменить размер | **Стрелки** перемещают, **Shift+стрелки** меняют размер. С **Ctrl** шаг равен 8 |
| Освободить место на экране | **Alt+0** скрывает панели и возвращает их |

Изменения макета сохраняются автоматически. Обработчики сохраняйте как обычный код. Для возврата к форме из вложенного контейнера нажмите **Esc**. Для отладки через **F5** установите расширение Go и Delve.

![Редактор событий и переход в обработчик](https://raw.githubusercontent.com/Go-Forms/GoFormsDesigner/main/images/events-ru.jpg)

## Таблица, поиск и файлы

В проекте **Участники соревнования** есть список, фильтр, сортировка, карточка записи и импорт с экспортом CSV. Выберите строку, измените баллы и нажмите **Enter**. Нажмите **Esc**, чтобы отменить правку. Сохраните результат через **Сохранить CSV…** и откройте файл снова.

![Пример с таблицей участников](https://raw.githubusercontent.com/Go-Forms/GoFormsDesigner/main/images/grid-ru.jpg)

**Перед работой без интернета** выполните **Подготовить зависимости проекта** и соберите приложение на нужной платформе. Затем включите `goforms.build.offline` и повторите сборку. Проверка обновлений по расписанию по умолчанию выключена. [Подробная инструкция](https://github.com/Go-Forms/GoFormsDesigner/blob/main/docs/designer.ru.md#без-интернета) · [Скачать справку библиотеки одним файлом](https://github.com/Go-Forms/GoForms/releases/download/v0.5.0/GoForms-ru.html)

## English

GoForms Designer is a WinForms-style visual designer for Go in VS Code. Place controls on a form, edit properties, double-click an event and run your app. Both the layout and the event handlers are Go source files.

**Choose your language**. The designer defaults to Russian. Run **GoForms → Language / Язык** and choose **English** before creating a project, click **EN** on the designer toolbar, or set `"goforms.language": "en"`. VS Code uses its own display language for Command Palette entries.

1. Install VS Code 1.85+ and Go 1.23+. Install the Fyne desktop prerequisites including a C compiler, or use the WebAssembly target with Go alone.
2. Open **Quick Start** in the Command Palette, pick a folder and name your project. Choose **Add a text box and a button** below the form.
3. Double-click the button, add `mf.textBox1.SetText("Hello!")` inside the new method and save. Press **Shift+F7** and choose **Run**. Click the button in the running app.
4. Use **Alt+1** to search the Toolbox, **Alt+2** for Properties, **Alt+3** for Events and **Alt+F1** for the selected control's reference. Try **Create New Project… → Contest participants** for a working data grid with filtering, editing and CSV files.

Run **Prepare Project Dependencies** while connected and build for each target you need. Enable `goforms.build.offline` and repeat the build before going offline.

![English designer with a form, Toolbox and Properties](https://raw.githubusercontent.com/Go-Forms/GoFormsDesigner/main/images/designer-en.jpg)

[User guide and control reference](https://github.com/Go-Forms/GoFormsDesigner/blob/main/docs/designer.md) · [GoForms documentation](https://go-forms.github.io/GoForms/reference.html) · [Offline GoForms manual](https://github.com/Go-Forms/GoForms/releases/download/v0.5.0/GoForms-en.html)

## Команды / Commands

Нажмите **Ctrl+Shift+P** и введите **GoForms**. В последнем столбце указаны идентификаторы для назначения собственных сочетаний клавиш.

Open **Ctrl+Shift+P** and type **GoForms**. Use the command IDs in your own keybindings.

| Команда | Command | ID |
| --- | --- | --- |
| Создать проект… | Create New Project... | `goforms.createProject` |
| Быстрый старт | Quick Start | `goforms.quickStart` |
| Язык / Language | Language / Язык | `goforms.chooseLanguage` |
| Открыть руководство конструктора | Open Designer Guide | `goforms.openHelp` |
| Подготовить зависимости проекта | Prepare Project Dependencies | `goforms.prepareProject` |
| Добавить форму… | New Form... | `goforms.newForm` |
| Создать тему… | New Theme... | `goforms.newTheme` |
| Открыть конструктор форм | Open Visual Designer | `goforms.openDesigner` |
| Открыть как код | Open as Text | `goforms.openAsText` |
| Указать папку GoForms… | Set Framework Path... | `goforms.setFrameworkPath` |
| Очистить код макета | Tidy Designer File | `goforms.tidyDesignerFile` |
| Проверить окружение | Check Setup | `goforms.checkSetup` |
| Открыть редактор темы | Edit Theme | `goforms.editTheme` |
| Открыть код темы | Open Theme as Text | `goforms.openThemeAsText` |
| Собрать… | Build... | `goforms.build` |
| Собрать для компьютера | Build for Desktop | `goforms.buildDesktop` |
| Запустить на компьютере | Run on Desktop | `goforms.runDesktop` |
| Собрать для браузера (WebAssembly) | Build for WebAssembly | `goforms.buildWasm` |
| Открыть готовую сборку в браузере | Serve WebAssembly Build in Browser | `goforms.serveWasm` |
| Запустить в браузере (WebAssembly) | Run in Browser (WebAssembly) | `goforms.runWasm` |
| Остановить сервер WebAssembly | Stop the WebAssembly Server | `goforms.stopServing` |
| Собрать APK для Android | Build for Android (APK) | `goforms.buildAndroid` |
| Установить APK на устройство | Install APK on Connected Device (adb) | `goforms.installAndroid` |
| Указать путь к Android NDK… | Set Android NDK Path... | `goforms.setAndroidNdkPath` |
| Указать путь к утилите fyne… | Set fyne CLI Path... | `goforms.setFynePath` |
| Открыть инструкцию по настройке… | Open Setup Guide (Android NDK, fyne CLI, WebAssembly) | `goforms.openSetupGuide` |
| Запустить… | Run... | `goforms.run` |
| Перейти к коду | View Code | `goforms.viewCode` |
| Перейти к форме | View Designer | `goforms.viewDesigner` |
| Начать отладку | Debug | `goforms.debug` |
| Добавить конфигурацию отладки (F5) | Add Debug Configuration (F5) | `goforms.addDebugConfig` |
| Сделать начальной формой | Set as Startup Form | `goforms.setStartupForm` |
| Проверить обновления… | Check for Updates... | `goforms.checkForUpdates` |

## Заготовки кода / Snippets

В файле Go введите `gf` и нажмите **Ctrl+Space**. Клавиша **Tab** переходит к следующему полю. Проверьте имена полей и получателя метода в своём проекте.

In a Go file, type `gf` and press **Ctrl+Space**. Use **Tab** to move through the fields. Match the receiver and field names to your form.

| Префикс / Prefix | Назначение | Usage |
| --- | --- | --- |
| `gfform` | Файл макета формы | Form, constructor and layout |
| `gfmain` | Точка входа приложения | Application entry point |
| `gfhandler` | Метод обработчика события | Event handler method |
| `gfwire` | Назначить готовый обработчик | Connect an existing handler |
| `gfbutton` | Кнопка с обработчиком | Button and Click handler |
| `gflabel` | Текстовая надпись | Text label |
| `gftextbox` | Поле с подсказкой | Text box with a placeholder |
| `gftextarea` | Многострочное поле | Multiline text box |
| `gfpassword` | Поле пароля | Password field |
| `gfcheckbox` | Флажок | Check box |
| `gfradio` | Группа переключателей | Radio button group |
| `gfcombo` | Раскрывающийся список | Drop-down list |
| `gflistbox` | Список с выбором | Selection list |
| `gfgrid` | Таблица со столбцами и строкой | Grid with columns and a row |
| `gftree` | Дерево с корневым узлом | Tree with a root node |
| `gfgroupbox` | Группа с дочерним элементом | Group box with a child control |
| `gfpanel` | Панель для элементов | Panel container |
| `gftabs` | Две вкладки с содержимым | Two tab pages with content |
| `gfanchor` | Привязка к краям контейнера | Anchor to the container edges |
| `gfdock` | Стыковка с краем | Dock a control |
| `gfmsgbox` | Подтверждение действия | Confirmation dialog |
| `gfinputbox` | Диалог ввода строки | Text input dialog |
| `gfopenfile` | Открыть файл и прочитать текст | Open and read a text file |
| `gfsavefile` | Сохранить текст в файл | Save text to a file |
| `gfshow` | Открыть вторую форму | Show another window |
| `gfshowdialog` | Диалог с результатом | Async dialog and result |
| `gfclose` | Закрыть диалог с ответом | Close a dialog with a result |
| `gfmenu` | Главное меню | Menu bar |
| `gftoolbar` | Панель команд | Toolbar |
| `gfstatusbar` | Строка состояния | Status bar |
| `gfcontextmenu` | Контекстное меню | Context menu |
| `gftimer` | Таймер с остановкой при закрытии | Timer with cleanup on close |
| `gftheme` | Тема приложения | Application theme |
| `gfload` | Обработчик загрузки формы | Form Load handler |
| `gfclosing` | Отменить закрытие формы | Cancel form closing |
| `gfclick` | Обработчик нажатия на месте | Inline Click handler |
| `gfaccept` | Кнопка для Enter | Default Enter button |
| `gfcancel` | Кнопка для Esc | Escape button |
| `gfpreview` | Перехватить клавишу до элемента | Preview a key on the form |
| `gfrows` | Добавить строки пакетом | Append rows in a batch |
| `gfbatch` | Обновить таблицу за один проход | Batch a grid update |
| `gfbind` | Привязать поле к текущей записи | Bind the current record to a field |
| `gfinvoke` | Передать результат в интерфейс | Update the UI from a worker |
| `gflayout` | Отложить пересчёт расположения | Batch layout changes |
| `gfdataerror` | Показать ошибку привязки | Handle a data binding error |

## Ссылки / Links

[GoForms](https://github.com/Go-Forms/GoForms) · [Исходники / Source](https://github.com/Go-Forms/GoFormsDesigner) · [Версии / Releases](https://github.com/Go-Forms/GoFormsDesigner/releases) · [Сообщить о проблеме / Report an issue](https://github.com/Go-Forms/GoFormsDesigner/issues) · [MIT](https://github.com/Go-Forms/GoFormsDesigner/blob/main/LICENSE)
