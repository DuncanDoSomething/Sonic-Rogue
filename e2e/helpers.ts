import { expect, type Page } from '@playwright/test';

/**
 * Sonic Rogue renders everything on a canvas, so there are no DOM elements to click.
 * The tests drive the game with the keyboard (like a player) and read the game state
 * through `window.game`, which main.ts exposes. No pixel or screenshot comparisons,
 * so the tests survive UI changes.
 *
 * Keep what `page.evaluate` returns small (numbers, strings, plain objects). A Phaser object (scene.start(...) returns the
 * ScenePlugin) gets copied with the whole game attached: that took 3 seconds per call, and 20 on a busy PC.
 * Wrap such a call in braces: `() => { ...scene.start('X'); }`.
 */

export interface BattleState {
  menu: string;
  wave: number;
  active: string;
  party: string[];
  playerHp: number;
  boost: number;
  enemyHp: number;
  enemyMaxHp: number;
  cursorMove: string;
}

/** Collects page errors and failed same-origin requests, so a test can assert that there were none. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => {
    // external fonts may be blocked on some networks; the game falls back to a monospace font
    if (r.url().startsWith('http://localhost')) errors.push(`requestfailed: ${r.url()}`);
  });
  return errors;
}

/** Fast text and battle speed, so the tests don't wait on animations. */
export async function openGame(page: Page, path = '/') {
  await page.addInitScript(() => {
    // het startscherm met de relic-keuze overslaan (de tests beginnen meteen met een gevecht)
    (window as unknown as { __skipStartRelic?: boolean }).__skipStartRelic = true;
    // en de vraag of je eerst de tutorial wilt doen (bij de eerste GAME START) ook
    localStorage.setItem('sonicrogue_tutorial_offered', '1');
    // de tests drukken meteen als een menu open is: de korte invoerpauze uit
    (window as unknown as { __noInputLock?: boolean }).__noInputLock = true;
    localStorage.setItem('sonic-rogue-settings', JSON.stringify({ textSpeed: 3, battleSpeed: 2, musicVolume: 0, sfxVolume: 0, battleStyle: 0, tips: 1, talk: 1 }));
  });
  await page.goto(path);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

export function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const g = (window as unknown as { game?: { scene: { getScenes(active: boolean): Array<{ scene: { key: string } }> } } }).game;
    return g ? g.scene.getScenes(true).map(s => s.scene.key) : [];
  });
}

export function battle(page: Page): Promise<BattleState> {
  return page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = (window as any).game.scene.getScene('Battle');
    return {
      menu: s.menu,
      wave: s.wave,
      active: s.player?.def.id,
      party: (s.party ?? []).map((f: { def: { id: string } }) => f.def.id),
      playerHp: s.player?.hp,
      boost: s.player?.boost,
      enemyHp: s.enemy?.hp,
      enemyMaxHp: s.enemy?.maxHp,
      cursorMove: s.player?.moves[s.cursor],
    };
  });
}

export async function press(page: Page, ...keys: string[]) {
  for (const k of keys) {
    await page.keyboard.press(k);
    await page.waitForTimeout(120);
  }
}

/** Waits until the battle menu is in the given state (e.g. 'command' = your turn). */
export async function waitForMenu(page: Page, menu: string) {
  await expect.poll(async () => (await battle(page)).menu, { timeout: 30_000 }).toBe(menu);
}

/**
 * Between two zones you walk through the Sonic Factory. With one open monitor: ZONES (B) shows NEXT ZONE, Z = GO.
 */
export async function throughFactory(page: Page) {
  // eerst de uitslag van de zone (GOT THROUGH): Z telt meteen af, Z nog eens = verder
  const results = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').children.getByName('zoneResults'));
  await expect.poll(async () => (await results()) || (await activeScenes(page)).includes('Factory'), { timeout: 30_000 }).toBe(true);
  for (let i = 0; i < 6 && await results(); i++) { await press(page, 'z'); await page.waitForTimeout(350); }
  await expect.poll(() => activeScenes(page), { timeout: 30_000 }).toContain('Factory');
  await page.waitForTimeout(400);
  await press(page, 'b');
  await page.waitForTimeout(450);
  await press(page, 'z');
  await expect.poll(() => activeScenes(page), { timeout: 15_000 }).not.toContain('Factory');
}

/** From a fresh page: boot screen, skip the intro, title menu, Game Start. */
export async function toCharacterSelect(page: Page) {
  await press(page, 'z');                       // "press any button" (unlocks audio)
  await page.waitForTimeout(400);
  await press(page, 'z');                       // skip the intro
  await press(page, 'z');                       // press start -> menu
  await press(page, 'z');                       // Game Start
  await expect.poll(() => activeScenes(page)).toContain('CharSelect');
}

/** Picks Sonic, Tails and Amy (the three starters) and waits for your first turn. */
export async function startRun(page: Page) {
  await toCharacterSelect(page);
  await page.waitForTimeout(400);
  await press(page, 'z');                       // Sonic
  await press(page, 'ArrowDown', 'z');          // Tails
  await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'z'); // Amy (past Knuckles and Cream, still locked)
  await expect.poll(() => activeScenes(page)).toContain('Battle');
  await closeTips(page, 'command');
  await noRandomDuo(page);
}

/**
 * Wacht tot het gevecht bij dit menu is. Staat er onderweg een tip van Tails open (met tips aan: het eerste gevecht begint met je
 * kaart, de meter en je passive, de eerste winst met je rank), dan sluit Z die. Met tips uit (zoals openGame ze zet) is dit gewoon
 * waitForMenu.
 */
export async function closeTips(page: Page, menu: string) {
  await expect.poll(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const st = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { menu: s.menu as string, tip: !!s.tipBox }; });
    if (st.menu !== menu && st.tip) await press(page, 'z');
    return st.menu;
  }, { timeout: 30_000, intervals: [250] }).toBe(menu);
}

/** Geen toevallige duo battles (vanaf wave 2 is daar kans op); de duo-test zet er zelf een aan met de testtoets. */
export async function noRandomDuo(page: Page) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await page.evaluate(() => { (window as any).game.scene.getScene('Battle').duoRoll = () => 1; });
}

/** Zet de reward onder de cursor vast op een Ring Monitor, zodat Z geen keuzemenu (Chaos Drive) opent. */
export function fixReward(page: Page) {
  return setup(page, "s.rewardChoices[s.cursor] = window.REWARDS.find(r => r.id === 'rings');");
}

/** Test setup shortcut: puts the game into a specific state through the game object. */
export function setup(page: Page, fn: string) {
  return page.evaluate(code => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = (window as any).game.scene.getScene('Battle');
    new Function('s', code)(s);
  }, fn);
}

/** Start a fresh battle with this team (also locked characters, like Shadow) and wait for your first turn. */
export async function startBattleWith(page: Page, party: string[]) {
  await page.evaluate(p => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = (window as any).game;
    g.scene.getScenes(true).forEach((sc: { scene: { key: string } }) => g.scene.stop(sc.scene.key));
    g.scene.start('Battle', { party: p });
  }, party);
  await waitForMenu(page, 'command');
  await noRandomDuo(page);
}
