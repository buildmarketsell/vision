import { expect, test, type Page } from '@playwright/test';
import { launch, makeFixture, menu } from './helpers';

const URL = `https://docs.google.com/document/d/14V9PXVVfrTx5vGuCQ1nFdm3uPymE6oppmXt7kEqplmc/view?tab=t.u9mffsookm0n&ref=${'x'.repeat(160)}`;
const PATH = `/Users/dan/Documents/${'LongFolderName'.repeat(12)}/page.html`;
/** Each shape long text takes in a message: a bare link, `code`, a heading, a quote, a list, a table, a code block. */
const MESSAGE = `${URL} - look at this\n\nFile \`${PATH}\`\n\n# ${URL}\n\n> ${URL}\n\n- ${URL}\n\n| Name | Link |\n| --- | --- |\n| Doc | ${URL} |\n\n\`\`\`\n${URL}\n\`\`\``;

/** Text drawn past the side edges of `selector`, unless a scrolling or clipping box inside it contains it. */
function spills(page: Page, selector: string): Promise<string[]> {
  return page.evaluate((query) => {
    const found: string[] = [];
    for (const box of document.querySelectorAll(query)) {
      const style = getComputedStyle(box);
      const edge = box.getBoundingClientRect();
      const left = edge.left + parseFloat(style.paddingLeft);
      const right = edge.right - parseFloat(style.paddingRight);
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode;
        let limit: Element = text.parentElement as Element;
        while (limit !== box && getComputedStyle(limit).overflowX === 'visible') limit = limit.parentElement as Element;
        const range = document.createRange();
        range.selectNodeContents(text);
        const rects = limit === box ? [...range.getClientRects()] : [limit.getBoundingClientRect()];
        if (rects.some((rect) => rect.width > 0 && (rect.left < left - 1 || rect.right > right + 1))) {
          found.push(`${box.className}: ${text.parentElement?.tagName} "${(text.textContent ?? '').slice(0, 40)}"`);
        }
      }
    }
    return found;
  }, selector);
}

test('long links and paths never leave their box in the Claude chat', async () => {
  const { userData } = makeFixture();
  const { app, page } = await launch(userData);
  try {
    const box = page.getByRole('textbox', { name: 'Message Claude' }).first();
    await expect(box).toBeEnabled({ timeout: 15_000 });
    await box.fill(MESSAGE);
    await box.press('Enter');
    await expect(page.locator('.assistant-text .code-wrap')).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ animations: 'disabled', path: 'test-results/long-text-chat.png' });
    expect(await spills(page, '.user-bubble, .assistant-text')).toEqual([]);
    await page.locator('.reading-surface').first().evaluate((element) => element.scrollTo(0, 0));
    await page.waitForTimeout(400); // Chromium paints the newly shown part a moment after a jump.
    await page.screenshot({ animations: 'disabled', path: 'test-results/long-text-message.png' });
  } finally {
    await app.close();
  }
});

test('long links never leave their box in agent chats', async () => {
  const { userData } = makeFixture();
  const { app, page } = await launch(userData);
  try {
    await menu(page).getByRole('tab', { name: 'Agents' }).click();
    await page.getByRole('button', { name: 'New agent' }).last().click();
    const sheet = page.getByRole('dialog', { name: 'New agent' });
    await sheet.getByRole('textbox', { name: 'Name' }).fill('Scout');
    await sheet.getByRole('textbox', { name: 'Job' }).fill('Keeps the store tidy.');
    await sheet.getByRole('button', { name: 'Create agent' }).click();
    const box = page.getByRole('textbox', { name: 'Message Scout' });
    await box.fill(MESSAGE);
    await box.press('Enter');
    await expect(page.locator('.agent-text .code-wrap')).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ animations: 'disabled', path: 'test-results/long-text-agent.png' });
    expect(await spills(page, '.agent-bubble, .agent-text')).toEqual([]);
  } finally {
    await app.close();
  }
});

test('boxes that only show sometimes wrap long text too', async () => {
  const { userData } = makeFixture();
  const { app, page } = await launch(userData);
  try {
    await expect(page.getByRole('textbox', { name: 'Message Claude' }).first()).toBeEnabled({ timeout: 15_000 });
    // Errors, refusals, approvals, questions and notes: the real classes, filled with a long link.
    await page.evaluate((url) => {
      const column = document.createElement('div');
      column.style.cssText = 'position:fixed;inset:40px auto auto 40px;width:420px;z-index:99;background:white;display:flex;flex-direction:column';
      const add = (className: string, inner?: string) => {
        const box = document.createElement('div');
        box.className = className;
        const target = inner ? box.appendChild(document.createElement('div')) : box;
        if (inner) target.className = inner;
        target.textContent = url;
        column.append(box);
      };
      add('notice');
      add('tool-blocked caption');
      add('code-block muted wrap');
      add('request-card', 'caption');
      add('request-card', 'title');
      add('option-button', 'caption');
      add('agent-notice');
      add('agent-note');
      column.id = 'samples';
      document.body.append(column);
    }, URL);
    await page.screenshot({ animations: 'disabled', path: 'test-results/long-text-boxes.png' });
    expect(await spills(page, '#samples > *:not(.code-block)')).toEqual([]);
    const error = page.locator('#samples .code-block');
    expect(await error.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  } finally {
    await app.close();
  }
});
