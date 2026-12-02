import { app } from 'electron';
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { crashPlace, createCrashLimit } from '../shared/crashPlace';

/** Writes errors to ~/Library/Logs/VISION/main.log. Never pass file contents or secrets here. */
export function logError(message: string, error?: unknown): void {
  const detail = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error ?? '');
  const line = `[${new Date().toISOString()}] ${message} ${detail}\n`;
  console.error(line);
  const logDir = app.getPath('logs');
  void mkdir(logDir, { recursive: true })
    .then(() => appendFile(join(logDir, 'main.log'), line))
    .catch(() => undefined);
}

/** Records crashes of the background and the windows. Electron only prints a warning for a rejection nobody caught; now it is recorded too. */
export function logCrashes(): void {
  const allow = createCrashLimit();
  const write = (line: string): void => {
    if (allow(line)) logError(line);
  };
  process.on('uncaughtExceptionMonitor', (error) => write(`Background crash ${crashPlace(error)}`));
  process.on('unhandledRejection', (error) => write(`Background crash ${crashPlace(error)}`));
  app.on('render-process-gone', (_event, _contents, { reason }) => {
    if (reason !== 'clean-exit') write(`Window process gone: ${reason}`);
  });
  app.on('web-contents-created', (_event, contents) => {
    // Only VISION's own windows: pages shown inside a preview have their own errors.
    if (contents.getType() !== 'window') return;
    contents.on('console-message', ({ level, message, lineNumber, frame }) => {
      const kind = /^Uncaught (?:\(in promise\) )?(\w*Error)\b/.exec(message)?.[1];
      if (level === 'error' && kind && frame === contents.mainFrame) write(`Window crash ${kind} at line ${lineNumber}`);
    });
  });
}
