import { expect, test } from '@playwright/test';
import { LIGHT_MATRIX_PALETTES } from '../../src/renderer/core/matrixPalettes';
import { launch, makeFixture, menu } from './helpers';

const hex = (color: number[]) => `#${color.slice(0, 3).map((part) => part.toString(16).padStart(2, '0')).join('')}`.toUpperCase();

test('matrix colors: picked in Settings for light themes, black in dark ones, kept after a restart', async () => {
  test.setTimeout(120_000);
  const { userData } = makeFixture();
  let { app, page } = await launch(userData);
  /** The most common color at the left edge is the background. */
  const background = async () => hex(await page.locator('.chat-backdrop').evaluate((canvas: HTMLCanvasElement) => {
    const data = canvas.getContext('2d')?.getImageData(0, 0, 60, canvas.height).data ?? [];
    const counts = new Map<string, number>();
    for (let i = 0; i < data.length; i += 4) {
      const key = `${data[i]},${data[i + 1]},${data[i + 2]}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return ([...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '0,0,0').split(',').map(Number);
  }));
  const openSettings = () => menu(page).getByRole('tab', { name: 'Settings' }).click();
  const closeSettings = () => menu(page).getByRole('tab', { name: 'Workspace' }).click();
  const picker = () => page.getByRole('radiogroup', { name: 'Matrix colors in light mode' });
  try {
    await page.setViewportSize({ width: 2000, height: 1250 });
    await expect(page.locator('.chat-backdrop')).toBeVisible({ timeout: 15_000 });
    await openSettings();
    await expect(picker()).toHaveCount(0);
    await page.getByRole('radiogroup', { name: 'Chat background' }).getByRole('radio', { name: 'Matrix' }).click();
    await expect(picker().getByRole('radio', { name: 'Mint' })).toHaveAttribute('aria-checked', 'true');

    await page.screenshot({ path: 'test-results/matrix-light-settings.png' });

    for (const palette of LIGHT_MATRIX_PALETTES) {
      await picker().getByRole('radio', { name: palette.name }).click();
      await closeSettings();
      await expect.poll(background).toBe(palette.background);
      await page.waitForTimeout(3000);
      await page.screenshot({ path: `test-results/matrix-light-${palette.id}.png` });
      await openSettings();
    }

    await picker().getByRole('radio', { name: 'Sky' }).click();
    await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: /Catppuccin/ }).click();
    await closeSettings();
    await expect.poll(background).toBe('#000000');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'test-results/matrix-dark.png' });
    await openSettings();
    await page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'VISION Light' }).click();
    await closeSettings();
    await expect.poll(background).toBe('#E4F1FC');

    await app.close();
    ({ app, page } = await launch(userData));
    await page.setViewportSize({ width: 2000, height: 1250 });
    await expect(page.locator('.chat-backdrop')).toBeVisible({ timeout: 15_000 });
    await expect.poll(background).toBe('#E4F1FC');
  } finally {
    await app.close();
  }
});
