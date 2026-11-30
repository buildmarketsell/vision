import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fileMention } from '../../src/shared/fileMentions';
import { locatePath } from '../../src/main/workspace/findFiles';

describe('fileMention', () => {
  it('accepts file names and paths, with spaces and emoji, and drops line numbers', () => {
    expect(fileMention('2026-11-20_bf-cta-block.html')).toBe('2026-11-20_bf-cta-block.html');
    expect(fileMention('👤 CLIENTS/kilo/outputs/page.html')).toBe('👤 CLIENTS/kilo/outputs/page.html');
    expect(fileMention('src/app.ts:42')).toBe('src/app.ts');
    expect(fileMention('src/app.ts#L42-L51')).toBe('src/app.ts');
    expect(fileMention('~/Documents/notes.md')).toBe('~/Documents/notes.md');
    expect(fileMention('👤 CLIENTS/kilo/outputs/images/')).toBe('👤 CLIENTS/kilo/outputs/images/');
  });

  it('rejects code, commands, links and numbers', () => {
    for (const text of ['npm run check', 'useState()', 'a = b.ts', 'https://x.com/a.html', '1.5', '--help.md', '*.ts', 'VISION', '']) {
      expect(fileMention(text), text).toBeNull();
    }
  });
});

describe('locatePath', () => {
  const folder = mkdtempSync(join(tmpdir(), 'vision-locate-'));
  mkdirSync(join(folder, '👤 CLIENTS', 'outputs'), { recursive: true });
  mkdirSync(join(folder, '.hidden'));
  writeFileSync(join(folder, '👤 CLIENTS', 'outputs', 'block.html'), '<p>hi</p>');
  writeFileSync(join(folder, '.hidden', 'secret.md'), 'x');
  const block = join(folder, '👤 CLIENTS', 'outputs', 'block.html');

  it('finds a file by path from the folder, absolute path, or bare name', async () => {
    const file = { path: block, isDirectory: false, isOutside: false };
    expect(await locatePath(folder, '👤 CLIENTS/outputs/block.html')).toEqual(file);
    expect(await locatePath(folder, block)).toEqual(file);
    expect(await locatePath(folder, 'block.html')).toEqual(file);
    expect(await locatePath(folder, 'outputs/block.html:3')).toEqual(file);
  });

  it('finds folders, by path or by their last part', async () => {
    const outputs = { path: join(folder, '👤 CLIENTS', 'outputs'), isDirectory: true, isOutside: false };
    expect(await locatePath(folder, '👤 CLIENTS/outputs/')).toEqual(outputs);
    expect(await locatePath(folder, 'outputs/')).toEqual(outputs);
  });

  it('finds a file or folder outside by its full path, and says it is outside', async () => {
    const outside = mkdtempSync(join(tmpdir(), 'vision-outside-'));
    const pdf = join(outside, 'scan.pdf');
    writeFileSync(pdf, 'x');
    expect(await locatePath(folder, pdf)).toEqual({ path: pdf, isDirectory: false, isOutside: true });
    expect(await locatePath(folder, `${outside}/`)).toEqual({ path: outside, isDirectory: true, isOutside: true });
    expect(await locatePath(folder, join(outside, 'gone.pdf'))).toBeNull();
  });

  it('never leaves the folder for a name or relative path, or looks in hidden folders', async () => {
    expect(await locatePath(folder, '../outside.md')).toBeNull();
    expect(await locatePath(folder, 'secret.md')).toBeNull();
    expect(await locatePath(folder, 'missing.html')).toBeNull();
    expect(await locatePath(folder, 42)).toBeNull();
  });
});
