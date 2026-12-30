import * as vscode from 'vscode';

export type Language = 'ru' | 'en';

/** The designer has its own language, even in an English installation of Code. */
export function language(): Language {
	return vscode.workspace.getConfiguration('goforms').get('language', 'ru' as Language) === 'en' ? 'en' : 'ru';
}

export function tr(ru: string, en: string): string {
	return language() === 'en' ? en : ru;
}

export async function chooseLanguage(value?: Language): Promise<void> {
	if (value !== 'ru' && value !== 'en') {
		const choice = await vscode.window.showQuickPick([
			{ label: 'Русский', value: 'ru' as const },
			{ label: 'English', value: 'en' as const },
		], { title: 'GoForms · Язык / Language' });
		if (!choice) return;
		value = choice.value;
	}
	const config = vscode.workspace.getConfiguration('goforms');
	const existing = config.inspect<Language>('language');
	await config.update('language', value, existing?.workspaceValue !== undefined
		? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global);
}
