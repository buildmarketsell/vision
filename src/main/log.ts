import { app } from 'electron';
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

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

/** An error's kind and where it happened. Its message is left out: it can quote what Dan wrote. */
function crashPlace(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown kind';
  const place = error.stack?.split('\n').find((line) => line.startsWith('    at '))?.trim() ?? '';
  return `${error.name} ${place}`;
}

/** Records crashes of the background and the windows. Only watches: what happens after a crash stays as it was. */
export function logCrashes(): void {
  process.on('uncaughtExceptionMonitor', (error) => logError(`Background crash ${crashPlace(error)}`));
  process.on('unhandledRejection', (error) => logError(`Background crash ${crashPlace(error)}`));
  app.on('render-process-gone', (_event, _contents, { reason }) => {
    if (reason !== 'clean-exit') logError(`Window process gone: ${reason}`);
  });
  app.on('web-contents-created', (_event, contents) => {
    // Only VISION's own windows: pages shown inside a preview have their own errors.
    if (contents.getType() !== 'window') return;
    contents.on('console-message', ({ level, message, lineNumber, frame }) => {
      const kind = /^Uncaught (?:\(in promise\) )?(\w*Error)\b/.exec(message)?.[1];
      if (level === 'error' && kind && frame === contents.mainFrame) logError(`Window crash ${kind} at line ${lineNumber}`);
    });
  });
}
