// UI text in new projects is chosen once at creation. Never run this
// translation on files opened from an existing project or on user input.
import { language } from './i18n';

const ru: Record<string, string> = {
	'Showing %d of %d': 'Показано %d из %d',
	'Save or cancel your changes first': 'Сначала сохраните или отмените изменения в карточке',
	'New participant': 'Новый участник',
	'Participant #%d': 'Участник № %d',
	'Save': 'Сохранить',
	'Enter to save, Esc to cancel': 'Enter — сохранить запись, Esc — отменить изменения',
	'Check your entry. ': 'Проверьте данные — ',
	'Record saved in memory. Click Save CSV… to write the file.': 'Запись сохранена в списке. Для записи на диск нажмите «Сохранить CSV…»',
	'Delete the record for “': 'Удалить запись «',
	'”?': '»?',
	'Delete record': 'Удаление записи',
	'Record deleted': 'Запись удалена из списка',
	'Please wait for the file operation to finish': 'Дождитесь завершения работы с файлом',
	'Close without saving the changes to CSV?': 'Закрыть окно без сохранения изменений в CSV?',
	'Contest results': 'Результаты соревнования',
	'Participants': 'Участники',
	'New record': 'Новая запись',
	'Open CSV…': 'Открыть CSV…',
	'Save CSV…': 'Сохранить CSV…',
	'Find by name or team': 'Поиск по имени или команде',
	'By ID': 'По номеру',
	'Highest score first': 'Сначала больше баллов',
	'By name': 'По имени',
	'No.': 'Номер',
	'Participant': 'Участник',
	'Team name': 'Команда',
	'Points': 'Баллы',
	'Participant details': 'Карточка участника',
	'Full name': 'Имя и фамилия',
	'Enter a team name': 'Название команды',
	'Score from 0 to 100': 'Баллы от 0 до 100',
	'Delete record…': 'Удалить запись…',
	'Replace the list without saving changes to CSV?': 'Заменить список, не сохраняя изменения в CSV?',
	'Open file': 'Открытие файла',
	'Open participant list': 'Открыть список участников',
	'Reading CSV…': 'Чтение CSV…',
	'Cannot open the list': 'Не удалось открыть список',
	'Records loaded — %d': 'Загружено записей — %d',
	'Cannot prepare CSV': 'Не удалось подготовить CSV',
	'Save participant list': 'Сохранить список участников',
	'Writing CSV…': 'Запись CSV…',
	'Cannot save CSV': 'Не удалось записать CSV',
	'Sent CSV to the browser. Check the saved file.': 'CSV передан браузеру. Проверьте сохранённый файл',
	'Records saved to CSV — %d': 'В CSV сохранено записей — %d',
	'ID must be between 1 and 999999': 'номер должен быть от 1 до 999999',
	'enter a participant name': 'введите имя участника',
	'enter a team name': 'введите название команды',
	'names and teams must be on one line': 'в имени или команде есть перенос строки',
	'enter a whole number from 0 to 100': 'укажите целое число баллов от 0 до 100',
	'save the CSV using UTF-8': 'сохраните CSV в кодировке UTF-8',
	'expected the header “%s”': 'нужен заголовок «%s»',
	'cannot read CSV record %d. Check the delimiter and quotes': 'ошибка CSV в записи %d. Проверьте разделители и кавычки',
	'line %d — ID must be an integer': 'строка %d — номер должен быть целым числом',
	'line %d — %w': 'строка %d — %w',
	'line %d — duplicate ID %d': 'строка %d — номер %d уже занят',
	'About {{MODULE}}': 'О программе {{MODULE}}',
	'A WinForms-style GUI framework for Go,\\nbuilt on top of Fyne.': 'Библиотека для Go в стиле WinForms\nна основе Fyne.',
	'What needs doing?': 'Что нужно сделать?', 'Add': 'Добавить', 'Clear done': 'Убрать выполненные',
	'Tap an item to mark it done': 'Нажмите на выполненное дело', 'Add your own above': 'Добавьте новое дело выше',
	'stranger': 'гость', 'Hello, %s!': 'Привет, %s!', 'Thanks for checking GoForms out!': 'Спасибо за интерес к GoForms!',
	'Subscribed!': 'Подписка оформлена', 'Theme: Light': 'Светлая тема', 'Theme: Dark': 'Тёмная тема', 'Theme: System': 'Системная тема',
	'{{MODULE}} - Main Form': '{{MODULE}} — Главная форма', 'Hello!': 'Привет!', 'Name:': 'Имя', 'your name': 'Ваше имя',
	'Greet': 'Поздороваться', 'About...': 'О программе', 'Options': 'Настройки', 'Subscribe to newsletter': 'Подписаться на новости',
	'Light': 'Светлая', 'Dark': 'Тёмная', 'System': 'Системная', 'USA': 'США', 'Russia': 'Россия', 'Germany': 'Германия',
	'Japan': 'Япония', 'Brazil': 'Бразилия', 'Country': 'Страна', 'Remove selected': 'Удалить выбранное', 'Clear all': 'Очистить список',
	'Apple': 'Яблоко', 'Banana': 'Банан', 'Cherry': 'Вишня', 'Dragonfruit': 'Питахайя', 'Elderberry': 'Бузина',
	'File': 'Файл', 'Exit': 'Выход', 'Help': 'Справка', 'About': 'О программе', 'Product Name': 'Название приложения',
	'Version 1.0.0': 'Версия 1.0.0', 'Copyright ©': 'Авторские права ©', 'Description': 'Описание', 'Your message here.': 'Текст сообщения.', 'Cancel': 'Отмена',
	'Sign in': 'Вход', 'User name': 'Имя пользователя', 'Password': 'Пароль', 'Application Title': 'Название приложения',
	'GoForms: run (desktop)': 'GoForms: Запустить приложение', 'GoForms: build (desktop)': 'GoForms: Собрать приложение',
	'GoForms: compile (wasm)': 'GoForms: Собрать для браузера', 'GoForms: package (android/arm64)': 'GoForms: Собрать для Android (arm64)',
	'GoForms: debug': 'GoForms: Отладка', 'GoForms: run': 'GoForms: Запуск без отладки',
};

export function localizeTemplate(name: string, text: string): string {
	if (language() === 'en') return text;
	// Keep Go identifiers and the two accepted CSV schemas intact.
	if (name === 'model.go') text = text.replace(/^var columns = englishColumns\r?$/m, 'var columns = russianColumns');
	if (name.endsWith('.go') || name.endsWith('.json')) {
		return text.replace(/"((?:[^"\\\n]|\\.)*)"/g, (original, word: string) =>
			Object.hasOwn(ru, word) ? JSON.stringify(ru[word]) : original);
	}
	if (name === 'index.html') {
		return text.replace('<html lang="en">', '<html lang="ru">')
			.replaceAll('Loading…', 'Загрузка…')
			.replace('Starting…', 'Запуск…')
			.replace('This browser has no WebAssembly support.', 'Браузер не поддерживает WebAssembly.')
			.replace('This browser has no WebGL support, which the app needs to draw.', 'Для отображения приложения нужен браузер с поддержкой WebGL.')
			.replace('Open this page through a web server (GoForms: Serve WebAssembly Build), not from disk - browsers refuse to run .wasm over file://.',
				'Откройте страницу через сервер командой GoForms для запуска WebAssembly в браузере.')
			.replace('Could not load {{WASM_FILE}}: ', 'Не удалось загрузить {{WASM_FILE}}. ');
	}
	return text;
}
