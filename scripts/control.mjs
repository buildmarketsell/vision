/**
 * Control tool: lets an agent use VISION without touching Dan's screen, data, accounts or `claude`.
 *   npm run control -- doctor                        is everything needed here?
 *   npm run control -- screens                       the menu's screens
 *   npm run control -- look <screen> [options]       open one, measure it, take a picture
 *   npm run control -- walk [options]                the same for every screen
 *   npm run control -- selftest                      proves the checks can fail (run after changing this file)
 * Options: --width 900  --theme <id>  --empty (no data)  --click "<name>" (repeatable, in order)
 * Exits 1 on page errors or content past the window's edge. Pictures: control-shots/.
 * Hard to use or missing something? Improve it here, or add a line to docs/friction.md.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, makeFixture, menu } from '../tests/e2e/helpers.ts';
import { seedFiles } from '../tests/e2e/fixtures/seed.ts';

const ROOT = resolve(import.meta.dirname, '..');
const SHOTS = join(ROOT, 'control-shots');
process.chdir(ROOT);

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { width: { type: 'string', default: '1440' }, theme: { type: 'string' }, empty: { type: 'boolean' }, click: { type: 'string', multiple: true, default: [] } },
});
const [command, screen] = positionals;

function newest(folder) {
  const times = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && entry.name !== '.DS_Store').map((entry) => statSync(join(entry.parentPath, entry.name)).mtimeMs);
  return Math.max(0, ...times);
}

/** src/renderer/public is copied in by npm install, so it says nothing about the code's age. */
function buildIsStale() {
  return !existsSync('out/main/index.js') || newest('src') > statSync('out/main/index.js').mtimeMs;
}

function buildIfStale() {
  if (!buildIsStale()) return;
  console.log('Building (the code is newer than the last build)…');
  execFileSync('npm', ['run', 'build'], { stdio: ['ignore', 'ignore', 'inherit'] });
}

function doctor() {
  const checks = [
    ['packages installed', existsSync('node_modules/electron/dist')],
    ['build exists and is fresh (look and walk rebuild it)', !buildIsStale()],
    ['fake claude for tests', existsSync('tests/e2e/fixtures/fake-claude.mjs')],
    ['change-note git hook on', execFileSync('git', ['config', '--default', '', 'core.hooksPath']).toString().trim() === '.githooks'],
  ];
  for (const [name, ok] of checks) console.log(`${ok ? 'ok  ' : 'NO  '}${name}`);
  return checks.every(([, ok]) => ok);
}

async function open() {
  buildIfStale();
  const { userData } = makeFixture();
  if (!options.empty) for (const [name, data] of Object.entries(seedFiles)) writeFileSync(join(userData, name), JSON.stringify(data));
  const { app, page } = await launch(userData);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: Number(options.width), height: 900 });
  if (options.theme) {
    await page.evaluate((id) => localStorage.setItem('vision.theme', id), options.theme);
    await page.reload();
  }
  await menu(page).getByRole('tab').first().waitFor();
  return { app, page, errors };
}

const screenNames = async (page) => (await menu(page).getByRole('tab').allTextContents()).map((name) => name.trim());

/** Visible things that stick out of the window and can't be scrolled to. */
function pastTheEdge(page) {
  return page.evaluate(() => {
    const scrolls = (element) => {
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowX)) return true;
      }
      return false;
    };
    return [...document.querySelectorAll('button, input, textarea, h1, h2, h3, main *')]
      .filter((element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && element.getClientRects().length)
      .filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && (box.right > innerWidth + 1 || box.left < -1) && !scrolls(element) && !element.closest('[inert]');
      })
      .slice(0, 5)
      .map((element) => `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''}`);
  });
}

async function report({ page, errors }) {
  const outside = await pastTheEdge(page);
  return [...errors.map((text) => `error: ${text}`), ...outside.map((text) => `past the window's edge: ${text}`)];
}

async function lookAt({ page, errors }, name) {
  errors.length = 0;
  await menu(page).getByRole('tab', { name, exact: true }).click();
  for (const target of options.click) {
    const clickable = page.locator('button, a, input, [role]').filter({ visible: true });
    const named = clickable.and(page.getByLabel(target, { exact: true }).or(page.getByText(target, { exact: true })));
    try {
      await named.first().click({ timeout: 5_000 });
    } catch {
      console.log(`NO  ${name}: nothing to click called "${target}"`);
      return false;
    }
  }
  await page.waitForTimeout(600); // entrances settle
  const path = join(SHOTS, `${name.toLowerCase().replace(/\W+/g, '-')}-${options.width}${options.theme ? `-${options.theme}` : ''}${options.empty ? '-empty' : ''}.png`);
  await page.screenshot({ animations: 'disabled', path });
  const problems = await report({ page, errors });
  console.log(`${problems.length ? 'NO  ' : 'ok  '}${name}  ${path}`);
  for (const problem of problems) console.log(`    ${problem}`);
  return problems.length === 0;
}

async function withApp(work) {
  mkdirSync(SHOTS, { recursive: true });
  const session = await open();
  try {
    return await work(session);
  } finally {
    await session.app.close();
  }
}

const commands = {
  doctor,
  screens: () => withApp(async ({ page }) => { console.log((await screenNames(page)).join('\n')); return true; }),
  look: () => withApp(async (session) => {
    const names = await screenNames(session.page);
    const name = names.find((each) => each.toLowerCase() === screen?.toLowerCase());
    if (!name) { console.log(`No screen "${screen ?? ''}". Screens: ${names.join(', ')}`); return false; }
    return lookAt(session, name);
  }),
  walk: () => withApp(async (session) => {
    let fine = true;
    for (const name of await screenNames(session.page)) fine = (await lookAt(session, name)) && fine;
    return fine;
  }),
};

/** Plants an error and a button off the edge: a walk that can't fail proves nothing. */
commands.selftest = () => withApp(async (session) => {
  await session.page.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const button = document.createElement('button');
    button.className = 'planted';
    button.textContent = 'x';
    button.style.cssText = 'position:absolute;left:1430px;width:200px;height:20px;top:200px';
    main.append(button);
    setTimeout(() => { throw new Error('planted'); }, 0);
  });
  await session.page.waitForTimeout(200);
  const found = await report(session);
  const ok = found.some((line) => line.startsWith('error: planted')) && found.some((line) => line.includes('planted') && line.startsWith('past'));
  console.log(ok ? 'ok  both planted faults found' : `NO  missed a planted fault: ${found.join(' | ') || 'nothing found'}`);
  return ok;
});

if (!commands[command]) {
  console.log(`Commands: ${Object.keys(commands).join(', ')}. How: the top of scripts/control.mjs.`);
  process.exit(1);
}
process.exit((await commands[command]()) ? 0 : 1);
