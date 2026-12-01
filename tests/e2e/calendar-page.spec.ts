import { expect, test } from '@playwright/test';
import { startFakeGoogle } from './fixtures/fake-google';
import { connectFakeGoogle, launch, makeFixture } from './helpers';

test('calendar page: Calendar in the menu fills the window with the week, see events, click an empty slot to add one', async () => {
  const google = await startFakeGoogle({ quarterHour: true });
  const { userData } = makeFixture();
  const { app, page } = await launch(userData, undefined, { VISION_GOOGLE_TEST_BASE: google.base });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sidebar = page.getByRole('complementary', { name: 'Sidebar' });
    await connectFakeGoogle(sidebar);
    // Picking Calendar in the menu (connectFakeGoogle does) fills the window with the week.
    await expect(page.locator('main .calendar-page')).toBeVisible();

    const calendar = page.locator('.calendar-page');
    await expect(calendar.locator('.week-event', { hasText: 'Call with the garage' })).toBeVisible();
    await expect(calendar.locator('.week-day-head[data-today="true"]')).toHaveCount(1);
    await expect(calendar.locator('.week-now')).toHaveCount(1);
    // A 15-minute event is one readable line: its title isn't cut off at the top or bottom.
    const visit = calendar.locator('.week-event', { hasText: 'Visita Inmobiliaria' });
    await visit.scrollIntoViewIfNeeded();
    await expect(visit).toHaveAttribute('data-short', 'true');
    const fits = await visit.evaluate((box) => {
      const title = box.querySelector('.week-event-title')?.getBoundingClientRect();
      const outer = box.getBoundingClientRect();
      return !!title && title.top >= outer.top && title.bottom <= outer.bottom;
    });
    expect(fits).toBe(true);
    const visitBox = await visit.boundingBox();
    if (visitBox) await page.screenshot({ path: 'test-results/calendar-short-event.png', clip: { x: visitBox.x - 40, y: visitBox.y - 60, width: visitBox.width + 80, height: 140 } });
    await page.screenshot({ animations: 'disabled', path: 'test-results/calendar-week.png' });

    const today = calendar.locator('.week-column[data-today="true"]');
    // The fake garage call sits two hours from now (on the hour); between 20:00 and 21:00 that is 22:00, so click 20:00 instead.
    const hour = new Date(Date.now() + 2 * 60 * 60_000).getHours() === 22 ? 20 : 22;
    // Scroll there first: late at night the fake call is at 01:00 and showing it leaves the evening out of view.
    const scroller = calendar.locator('.week-scroll');
    await scroller.evaluate((element, top) => (element.scrollTop = top), (hour - 2) * 48);
    const box = await today.boundingBox();
    if (!box) throw new Error('no today column');
    await page.mouse.click(box.x + box.width / 2, box.y + hour * 48 + 10);
    const form = page.locator('.calendar-popover').getByRole('form', { name: 'New event' });
    await expect(form.getByRole('textbox', { name: 'Start time' })).toHaveValue(`${hour}:00`);
    await form.getByRole('textbox', { name: 'Event name' }).fill('Plan the week');
    await page.screenshot({ animations: 'disabled', path: 'test-results/calendar-week-new.png' });
    await form.getByRole('button', { name: 'Add event' }).click();
    await expect(calendar.locator('.week-event', { hasText: 'Plan the week' })).toBeVisible();
    expect(google.created[0]).toMatchObject({ summary: 'Plan the week' });

    // Drag from 16:00 down to 17:20: the form gets 16:00–17:30 (each end covers its quarter hour).
    // On a day without events: the fake ones move with the clock, and a drag can't start on one.
    const column = calendar.locator('.week-column:not(:has(.week-event))').first();
    await column.scrollIntoViewIfNeeded();
    await scroller.evaluate((element) => (element.scrollTop = 14 * 48));
    const area = await column.boundingBox();
    if (!area) throw new Error('no column');
    await page.mouse.move(area.x + area.width / 2, area.y + 16 * 48 + 5);
    await page.mouse.down();
    await page.mouse.move(area.x + area.width / 2, area.y + 17 * 48 + 20, { steps: 6 });
    await expect(calendar.locator('.week-selection')).toHaveText('16:00 – 17:30');
    await page.screenshot({ animations: 'disabled', path: 'test-results/calendar-drag.png' });
    await page.mouse.up();
    const dragged = page.locator('.calendar-popover').getByRole('form', { name: 'New event' });
    await expect(dragged.getByRole('textbox', { name: 'Start time' })).toHaveValue('16:00');
    await expect(dragged.getByRole('textbox', { name: 'End time' })).toHaveValue('17:30');
    await expect(calendar.locator('.week-selection')).toHaveCount(1);
    await dragged.getByRole('button', { name: 'Cancel' }).click();
    await expect(calendar.locator('.week-selection')).toHaveCount(0);

    await calendar.getByRole('button', { name: 'Next week' }).click();
    await expect(calendar.locator('.week-day-head[data-today="true"]')).toHaveCount(0);
    await calendar.getByRole('button', { name: 'Today' }).click();
    await expect(calendar.locator('.week-day-head[data-today="true"]')).toHaveCount(1);
  } finally {
    await app.close();
    google.close();
  }
});
