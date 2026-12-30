import { spawn, ChildProcessWithoutNullStreams } from 'child_process';
import { createInterface } from 'readline';
import type { GoFormsTool, ControlDesc, EditPlan, FormModel, Op } from './goTool';
import { tr } from './i18n';

type Result = { source: string; model: FormModel; catalog: Record<string, ControlDesc>; categories: string[] };
type Handler = { method: string; paramType?: string };
type Call = { id: number; resolve: (value: any) => void; reject: (error: Error) => void; timer: NodeJS.Timeout };

/**
 * A single read-only helper for one form. No socket, shell or background
 * daemon. The editor serializes actions and retains ownership of all writes.
 * EOF disposes the Go process even when VS Code shuts down unexpectedly.
 */
export class LayoutSession {
	private process?: ChildProcessWithoutNullStreams;
	private pending?: Call;
	private id = 0;
	private closed = false;

	constructor(private readonly tool: Pick<GoFormsTool, 'ensureBinary'>, private readonly file: string) {}

	open(): Promise<Result> { return this.request('open'); }
	parse(): Promise<FormModel> { return this.request('parse'); }
	plan(ops: Op[], handlers?: Handler[]): Promise<EditPlan> { return this.request('plan', { ops, handlers }); }

	private async request<T>(command: string, args: object = {}): Promise<T> {
		const binary = this.process ? undefined : await this.tool.ensureBinary();
		if (this.closed) throw new Error(tr('Форма закрыта.', 'Form closed.'));
		if (this.pending) throw new Error(tr('Дождитесь завершения предыдущей правки.', 'A previous edit is still in progress.'));
		const child = this.process ?? this.start(binary!);
		const id = ++this.id;
		const line = JSON.stringify({ id, command, ...args }) + '\n';
		return new Promise<T>((resolve, reject) => {
			const timer = setTimeout(() => {
				this.stop(child, new Error(tr('Конструктор не получил ответ от Go. Повторите действие.',
					'The Go helper timed out. Try again.')));
			}, 30000);
			this.pending = { id, resolve, reject, timer };
			child.stdin.write(line, err => { if (err) this.stop(child, err); });
		});
	}

	private start(binary: string): ChildProcessWithoutNullStreams {
		const child = this.process = spawn(binary, ['session', this.file], { windowsHide: true });
		let details = '';
		child.stderr.setEncoding('utf8');
		child.stderr.on('data', chunk => { details = (details + chunk).slice(-4096); });
		const fail = (error: Error) => this.stop(child, error);
		child.on('error', fail);
		child.stdin.on('error', fail);
		child.stdout.on('error', fail);
		child.once('close', () => this.stop(child, new Error(details.trim() ||
			tr('Go завершил работу. Повторите действие.', 'The Go helper exited. Try again.'))));
		const replies = createInterface({ input: child.stdout, crlfDelay: Infinity });
		replies.on('error', fail);
		replies.on('line', line => {
			if (child !== this.process) return;
			try {
				const reply = JSON.parse(line);
				const call = this.pending;
				if (!call || call.id !== reply.id || (!reply.result && !reply.error)) {
					throw new Error(tr('Не удалось прочитать ответ Go.', 'Unexpected response from the Go helper.'));
				}
				clearTimeout(call.timer);
				this.pending = undefined;
				if (reply.error) call.reject(new Error(reply.error));
				else call.resolve(reply.result);
			} catch (error) {
				this.stop(child, error as Error);
			}
		});
		return child;
	}

	private stop(child: ChildProcessWithoutNullStreams, error: Error): void {
		if (this.process !== child) return;
		this.process = undefined;
		child.stdin.end();
		if (child.exitCode === null && !child.killed) child.kill();
		if (this.pending) {
			clearTimeout(this.pending.timer);
			this.pending.reject(error);
			this.pending = undefined;
		}
	}

	dispose(): void {
		this.closed = true;
		if (this.process) this.stop(this.process, new Error(tr('Форма закрыта.', 'Form closed.')));
	}
}
