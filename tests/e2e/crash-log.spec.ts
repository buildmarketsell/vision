import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { launch, makeFixture } from './helpers';

test('crashes reach the log, without what they were about, and tests never write to the real one', async () => {
  const { userData } = makeFixture();
  const { app, page } = await launch(userData);
  const log = join(userData, 'logs', 'main.log');
  const text = (): string => (existsSync(log) ? readFileSync(log, 'utf8') : '');

  expect(await app.evaluate(({ app: electron }) => electron.getPath('logs'))).toBe(join(userData, 'logs'));

  await app.evaluate(() => void Promise.reject(new RangeError('private note')));
  await expect.poll(text).toContain('Background crash RangeError');

  await page.evaluate(() => void setTimeout(() => { throw new TypeError('private note'); }));
  await expect.poll(text).toContain('Window crash TypeError');

  expect(text()).not.toContain('private note');
  await app.close();
});
