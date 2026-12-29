import { expect, test, type Page } from '@playwright/test';
import { openGame, press } from './helpers';

// The wiki next to the game (/wiki/, docs/design/wiki.md). What is on the pages is checked in tests/wiki.test.ts; here we click around in it.

/** Script errors, and files that are missing. */
function trackProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', e => problems.push(e.message));
  page.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  return problems;
}
const shownCards = (page: Page, list: string) => page.locator(`[data-list="${list}"] > *:visible`);

test.describe('Sonic Rogue wiki', () => {
  test('every page opens, on a phone too', async ({ page }) => {
    const problems = trackProblems(page), paths = new Set<string>();
    for (const from of ['/wiki/', '/wiki/heroes/', '/wiki/zones/', '/wiki/bosses/']) {
      await page.goto(from);
      for (const path of await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map(a => a.pathname))) if (path.startsWith('/wiki/')) paths.add(path);
    }
    expect(paths.size).toBeGreaterThan(30);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('h1:visible')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} is too wide`).toBeLessThanOrEqual(390);
    }
    expect(problems).toEqual([]);
  });

  test('a spoiler stays closed until you want to see it', async ({ page }) => {
    await page.goto('/wiki/heroes/');
    await expect(shownCards(page, 'hero')).toHaveText(['Sonic', 'Tails', 'Knuckles', 'Amy', 'Cream', /\?\?\?/, /\?\?\?/]);
    // the warning first: "Go back" brings you back to the list
    await shownCards(page, 'hero').nth(5).click();
    await expect(page.getByRole('heading', { name: 'Spoiler warning' })).toBeVisible();
    await expect(page).toHaveTitle(/^Secret hero 1/);
    await page.getByRole('button', { name: 'Go back' }).click();
    await expect(page).toHaveURL(/\/wiki\/heroes\/$/);
    // "Show me" opens only this one, and he is remembered
    await shownCards(page, 'hero').nth(5).click();
    await page.getByRole('button', { name: 'Show me' }).click();
    await expect(page.getByRole('heading', { name: 'Shadow', exact: true })).toBeVisible();
    await expect(page).toHaveTitle(/^Shadow/);
    await page.goto('/wiki/heroes/');
    await expect(shownCards(page, 'hero')).toHaveText(['Sonic', 'Tails', 'Knuckles', 'Amy', 'Cream', 'Shadow', /\?\?\?/]);
    // never again: then everything is open, until you hide the spoilers
    await page.goto('/wiki/bosses/final-boss/');
    await page.getByText("Don't warn me about spoilers again").click();
    await page.getByRole('button', { name: 'Show me' }).click();
    await expect(page.locator('.boss-head h1')).toBeVisible();
    await page.goto('/wiki/heroes/');
    await expect(shownCards(page, 'hero').last()).toHaveText('Silver');
    await page.getByRole('button', { name: 'Hide spoilers again' }).click();
    await expect(shownCards(page, 'hero').last()).toHaveText(/\?\?\?/);
  });

  test('search', async ({ page }) => {
    await page.goto('/wiki/guide/');
    const box = page.getByRole('searchbox', { name: 'Search the wiki' }), hits = page.locator('.hits a');
    await box.fill('shadow');
    await expect(page.getByText('Nothing found.')).toBeVisible();
    await box.fill('twin');
    await expect(hits.filter({ hasText: 'Twinkle Snow' })).toBeVisible();
    await box.fill('homing atta');
    await expect(hits).toHaveCount(1);
    await box.press('Enter');
    await expect(page).toHaveURL(/\/wiki\/heroes\/sonic\/#homingAttack$/);
    await expect(page.locator('#homingAttack')).toBeInViewport();
  });

  test('filters, tabs and the level slider', async ({ page }) => {
    await page.goto('/wiki/relics/');
    const all = await shownCards(page, 'relic').count();
    await page.getByRole('button', { name: 'SPEED' }).click();
    const speed = await shownCards(page, 'relic').count();
    expect(speed).toBeGreaterThan(5);
    expect(speed).toBeLessThan(all);
    await expect(page.locator('[data-count="relic"]')).toHaveText(`${speed}`);
    await page.getByPlaceholder('Search a relic or effect').fill('speed shoes');
    await expect(shownCards(page, 'relic')).toHaveCount(1);
    await page.getByPlaceholder('Search a relic or effect').fill('zzz');
    await expect(page.getByText('No relic found.')).toBeVisible();

    await page.goto('/wiki/heroes/tails/#team');
    await expect(page.getByRole('heading', { name: 'Team moves' })).toBeVisible();
    await page.getByRole('tab', { name: 'Profile' }).click();
    const hp = page.locator('.stat-box b').first(), before = Number(await hp.textContent());
    await page.getByRole('slider').fill('60');
    await expect(page.locator('.level b')).toHaveText('60');
    expect(Number(await hp.textContent())).toBeGreaterThan(before);
  });

  test('the menu on a phone, and back to the game', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/wiki/');
    const menu = page.getByRole('navigation', { name: 'Pages' });
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Open the menu' }).click();
    await menu.getByRole('link', { name: 'Bosses' }).click();
    await expect(page).toHaveURL(/\/wiki\/bosses\/$/);
    await expect(menu).toBeHidden();
    await page.goto('/wiki/');
    await page.getByRole('link', { name: 'Play the game' }).first().click();
    await page.waitForFunction(() => (window as unknown as { game?: unknown }).game !== undefined);
    expect(new URL(page.url()).pathname).toBe('/');
  });

  const title = (page: Page) => page.evaluate(() => { const t = (window as any).game.scene.getScene('Title'); return { phase: t.phase as string, cursor: t.cursor as number }; });
  /** A new tab with the wiki, while the game stays where it is. */
  async function opensWiki(page: Page, act: () => Promise<void>) {
    const [wiki] = await Promise.all([page.waitForEvent('popup'), act()]);
    await expect(wiki).toHaveURL(/\/wiki\/$/);
    await expect(wiki).toHaveTitle('Sonic Rogue Wiki');
    await wiki.close();
    expect(new URL(page.url()).pathname).toBe('/');
    expect((await title(page)).phase).toBe('menu');
  }
  test('the WIKI button on the title screen opens a new tab, with the keys and the mouse', async ({ page }) => {
    const problems = trackProblems(page);
    await page.setViewportSize({ width: 960, height: 540 });  // (the game is 480 wide, so a click is times 2)
    await openGame(page);
    await press(page, 'z');
    await page.waitForTimeout(400);
    await press(page, 'z', 'z');                 // skip intro, press start
    await press(page, 'ArrowDown', 'ArrowLeft'); // HOW TO PLAY, and left to the button on its own
    expect((await title(page)).cursor).toBe(5);
    await opensWiki(page, () => press(page, 'z'));
    await press(page, 'ArrowRight');             // back to where you were
    expect((await title(page)).cursor).toBe(1);
    await page.waitForTimeout(1000);             // (holding the key down opens only one tab)
    await opensWiki(page, () => page.mouse.click(58 * 2, 246 * 2));
    expect(problems).toEqual([]);
  });

  test.describe('on a phone', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 960, height: 540 } });
    test('the WIKI button opens a new tab, and TAP TO START in the same corner does not', async ({ page }) => {
      await openGame(page);
      const phase = (p: string) => expect.poll(async () => (await title(page)).phase).toBe(p);
      await page.touchscreen.tap(480, 270);
      await phase('intro');
      await page.touchscreen.tap(480, 270);
      await phase('press');
      let tabs = 0;
      page.on('popup', () => { tabs++; });
      await page.touchscreen.tap(58 * 2, 246 * 2);
      await phase('menu');
      await page.waitForTimeout(900);
      expect(tabs).toBe(0);
      await opensWiki(page, () => page.touchscreen.tap(58 * 2, 246 * 2));
    });
  });
});
