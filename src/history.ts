import * as fs from 'fs';
import * as path from 'path';
import { tr } from './i18n';

export interface FileChange {
	file: string;
	before: string | null;
	after: string | null;
}

type Step = { files: FileChange[]; group?: string };
type DirtyCheck = (file: string) => boolean;
let sequence = 0;

function read(file: string): string | null {
	try {
		return fs.readFileSync(file, 'utf8');
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
		throw e;
	}
}

function conflict(file: string): Error {
	const name = path.basename(file);
	return new Error(tr(
		`В ${name} появились изменения. Действие отменено, ваш код остался на месте. Проверьте файл.`,
		`${name} has changed. No edits were applied. Check the file before editing the form again.`
	));
}

// Only write files this action changed. A snapshot of every .go file in
// the folder would silently roll back unrelated user edits.
function apply(files: FileChange[], reverse: boolean, dirty: DirtyCheck): void {
	const changes = files.map(({ file, before, after }) => reverse
		? { file, before: after, after: before } : { file, before, after });
	for (const { file, before } of changes) {
		if (dirty(file)) {
			throw new Error(tr(`Сохраните изменения в ${path.basename(file)} и повторите действие.`,
				`Save ${path.basename(file)} and try again.`));
		}
		if (read(file) !== before) throw conflict(file);
	}

	// Stage all writes before replacing anything. A failed operation never
	// advances either history stack.
	const staged = new Map<string, string>();
	const applied: FileChange[] = [];
	try {
		for (const { file, before, after } of changes) {
			const stat = before === null ? undefined : fs.lstatSync(file);
			if (stat && (!stat.isFile() || !(stat.mode & 0o222))) throw conflict(file);
			if (after === null) continue;
			const temp = path.join(path.dirname(file), `.${path.basename(file)}.goforms-${process.pid}-${++sequence}.tmp`);
			const fd = fs.openSync(temp, 'wx', stat?.mode ?? 0o644);
			staged.set(file, temp);
			try { fs.writeFileSync(fd, after, 'utf8'); } finally { fs.closeSync(fd); }
		}
		for (const change of changes) {
			const { file, before, after } = change;
			if (read(file) !== before) throw conflict(file);
			if (after === null) fs.unlinkSync(file);
			else {
				fs.renameSync(staged.get(file)!, file);
				staged.delete(file);
			}
			applied.push(change);
		}
	} catch (error) {
		for (const { file, before, after } of applied.reverse()) {
			if (read(file) !== after) continue;
			if (before === null) fs.unlinkSync(file);
			else fs.writeFileSync(file, before);
		}
		throw error;
	} finally {
		for (const temp of staged.values()) {
			try { fs.unlinkSync(temp); } catch { /* a failed write already reports the cause */ }
		}
	}
}

/** Each undo/redo checks both sides of the action before changing either one. */
export class FormHistory {
	private readonly past: Step[] = [];
	private readonly future: Step[] = [];

	constructor(private readonly dirty: DirtyCheck = () => false) {}

	get state(): { canUndo: boolean; canRedo: boolean } {
		return { canUndo: !!this.past.length, canRedo: !!this.future.length };
	}

	commit(changes: FileChange[], group?: string): void {
		const files = changes.filter(c => c.before !== c.after);
		if (!files.length) return;
		apply(files, false, this.dirty);
		const previous = this.past.at(-1);
		if (group && previous && previous.group === group && !this.future.length &&
			files.length === previous.files.length &&
			files.every((c, i) => c.file === previous.files[i].file && c.before === previous.files[i].after)) {
			previous.files = files.map((c, i) => ({ ...c, before: previous.files[i].before }));
			if (previous.files.every(c => c.before === c.after)) this.past.pop();
		} else {
			this.past.push({ files, group });
			if (this.past.length > 100) this.past.shift();
		}
		this.future.length = 0;
	}

	step(undo: boolean): void {
		const [from, to] = undo ? [this.past, this.future] : [this.future, this.past];
		const step = from.at(-1);
		if (!step) throw new Error(undo ? tr('Нечего отменять', 'Nothing to undo') : tr('Нечего повторять', 'Nothing to redo'));
		apply(step.files, undo, this.dirty);
		from.pop();
		to.push(step);
	}
}
