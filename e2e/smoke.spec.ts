import { expect, test, type Page } from '@playwright/test';
import { activeScenes, battle, closeTips, fixReward, openGame, press, setup, startBattleWith, startRun, throughFactory, toCharacterSelect, trackErrors, waitForMenu } from './helpers';

test.describe('Sonic Rogue smoke tests', () => {
  test('the game boots without errors', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
  });

  test('intro, title screen and character select', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await toCharacterSelect(page);
    expect(await activeScenes(page)).not.toContain('Title');
    expect(errors).toEqual([]);
  });

  test('picking a team of three starts a run with that team', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    const s = await battle(page);
    expect(s.party).toEqual(['sonic', 'tails', 'amy']);
    expect(s.active).toBe('sonic');
    expect(s.wave).toBe(1);
  });

  test('a turn: Spin Attack builds Boost and the battle continues', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    // Sonic is fast enough to one-shot a wave-1 foe now; the foe always hits (no dodge, no Boost-stealing Shark Jet)
    await setup(page, "s.enemy.hp = 9999; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000 });");
    const before = await battle(page);
    await press(page, 'z', 'z');                // Fight > Spin Attack
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    const after = await battle(page);
    expect(after.boost).toBeGreaterThan(before.boost);   // free move: +1 Boost (and +1 more if Sonic got hit)
    expect(errors).toEqual([]);
  });

  test('winning a wave: rewards, then the switch question before the next wave', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');  // Fight > Homing Attack (never misses, goes first)
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');                     // take a reward
    await waitForMenu(page, 'choice');          // "Will you switch characters?"
    expect((await battle(page)).wave).toBe(2);
    await press(page, 'ArrowDown', 'z');        // No
    await waitForMenu(page, 'command');
    expect((await battle(page)).active).toBe('sonic');
  });

  test('switching through Party costs a turn and swaps the active character', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await press(page, 'ArrowRight', 'z');       // Party
    await waitForMenu(page, 'choice');
    await press(page, 'z');                     // first one you can pick: Tails
    await waitForMenu(page, 'command');
    expect((await battle(page)).active).toBe('tails');
  });

  test('a KO sends in the next teammate instead of ending the run', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    // Sonic on 1 HP, the foe always hits first and Sonic's attack can't land
    // de vijand raakt altijd (anders is de test afhankelijk van zijn accuracy)
    // (en Sonic Speed ontwijkt niet)
    await setup(page, 's.player.hp = 1; s.enemy.hp = 9999; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000 }); s.runTurn({ ...s.player.moves.map((m) => window.MOVES[m])[0], accuracy: 0, priority: -9 });');
    await waitForMenu(page, 'choice');          // "Who goes next?"
    await press(page, 'z');
    await waitForMenu(page, 'command');
    const s = await battle(page);
    expect(s.active).not.toBe('sonic');
    expect(s.party).toHaveLength(3);
  });

  test('regression: the ultimate can be selected with the arrow keys', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.player.level = 30; s.player.boost = 6;');
    await press(page, 'z', 'ArrowRight', 'ArrowDown');   // Fight > bottom-right slot
    expect((await battle(page)).cursorMove).toBe('lightSpeed');
  });

  test('regression: Light Speed Attack really gives Sonic SPD +3', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.player.level = 30; s.player.boost = 6; s.enemy.hp = 9999;');
    await press(page, 'z', 'ArrowRight', 'ArrowDown', 'z');
    await waitForMenu(page, 'command');
    const spd = await page.evaluate(() => (window as any).game.scene.getScene('Battle').player.stages.spd);
    expect(spd).toBe(3);
  });

  test('auto-save: after a reload you can continue from the same wave with the same team', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');  // win wave 1
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');
    await waitForMenu(page, 'choice');          // wave 2 started (and was saved)
    await page.reload();
    await expect.poll(() => activeScenes(page)).toContain('Title');
    await press(page, 'z');
    await page.waitForTimeout(400);
    await press(page, 'z', 'z', 'z');           // skip intro, menu, Game Start -> Continue prompt
    await press(page, 'z');                     // Continue
    await expect.poll(() => activeScenes(page)).toContain('Battle');
    await expect.poll(async () => (await battle(page)).wave).toBe(2);
    expect((await battle(page)).party).toEqual(['sonic', 'tails', 'amy']);
  });

  test('pause menu: Save & Quit goes to the title screen and the run can be continued', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await waitForMenu(page, 'command');
    await press(page, 'm');
    await expect.poll(() => activeScenes(page)).toContain('Pause');
    await press(page, 'ArrowUp', 'z');          // Save & Quit (last row)
    await expect.poll(() => activeScenes(page)).toContain('Title');
    expect(await activeScenes(page)).not.toContain('Battle');
    await page.waitForTimeout(300);
    await press(page, 'z', 'z');                // title menu: Game Start, Continue
    await expect.poll(() => activeScenes(page)).toContain('Battle');
    await expect.poll(async () => (await battle(page)).wave).toBe(1);
    expect((await battle(page)).party).toEqual(['sonic', 'tails', 'amy']);
    expect(errors).toEqual([]);
  });

  test('sonic factory pause menu (M): Save & Quit there continues in the Factory; Save & Quit in the next battle continues in that battle', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, 's.wave = 10; s.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');          // win the "boss" wave
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');
    // GOT THROUGH, then the Sonic Factory
    const results = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').children.getByName('zoneResults'));
    await expect.poll(async () => (await results()) || (await activeScenes(page)).includes('Factory'), { timeout: 30_000 }).toBe(true);
    for (let i = 0; i < 6 && await results(); i++) { await press(page, 'z'); await page.waitForTimeout(350); }
    await expect.poll(() => activeScenes(page), { timeout: 30_000 }).toContain('Factory');
    await page.waitForTimeout(500);
    await press(page, 'm');
    await expect.poll(() => activeScenes(page)).toContain('Pause');
    await press(page, 'ArrowUp', 'z');                  // Save & Quit (last row)
    await expect.poll(() => activeScenes(page)).toContain('Title');
    expect(await activeScenes(page)).not.toContain('Factory');
    await page.waitForTimeout(300);
    await press(page, 'z', 'z');                        // Game Start, Continue: back in the Factory
    await expect.poll(() => activeScenes(page), { timeout: 15_000 }).toContain('Factory');
    // into Leaf Forest; Save & Quit in that first battle: Continue goes straight back into it (not the Factory again)
    await page.waitForTimeout(500);
    await press(page, 'b');
    await page.waitForTimeout(450);
    await press(page, 'z');
    await expect.poll(() => activeScenes(page), { timeout: 15_000 }).not.toContain('Factory');
    await waitForMenu(page, 'choice');                  // "Will you switch characters?"
    await press(page, 'ArrowDown', 'z');
    await waitForMenu(page, 'command');
    await press(page, 'm');
    await expect.poll(() => activeScenes(page)).toContain('Pause');
    await press(page, 'ArrowUp', 'z');
    await expect.poll(() => activeScenes(page)).toContain('Title');
    await page.waitForTimeout(300);
    await press(page, 'z', 'z');
    await expect.poll(() => activeScenes(page)).toContain('Battle');
    await waitForMenu(page, 'choice');
    expect(await activeScenes(page)).not.toContain('Factory');
    expect((await battle(page)).wave).toBe(11);
    expect(errors).toEqual([]);
  });

  test('Tails: Sabotage lowers an enemy stat on every hit; Glove Punch stuns 2 turns (50%, once per fight), then he swaps out', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['tails', 'sonic', 'amy']);
    const st = () => page.evaluate(() => {
      const s = (window as any).game.scene.getScene('Battle');
      return { stun: s.enemy.stun, sabotage: (window as any).__sab, active: s.player.def.id, menu: s.menu };
    });
    // Copter Dive: Sabotage verlaagt één stat van de vijand met 1
    await setup(page, `
      window.__sab = 0;
      // (Sabotage laat geen regel tekst meer zien, maar een stat-tagje: we tellen de stat-verlaging zelf)
      const cs = s.changeStage.bind(s);
      s.changeStage = (f, k, by, prefix = '', ...a) => { if (prefix.startsWith('Sabotage!')) window.__sab++; return cs(f, k, by, prefix, ...a); };
      s.player.boost = 6; s.player.hp = 9999; s.enemy.hp = 9999; s.runTurn(window.MOVES.copterDive);`);
    await expect.poll(async () => (await st()).sabotage, { timeout: 20_000 }).toBe(1);
    await waitForMenu(page, 'command');
    // Glove Punch eerst: verdoofd, en daarna kies je wie erin komt (zoals U-turn)
    // (de stun is maar 50%: de dobbelsteen vast op raak)
    await setup(page, 's.enemy.stun = 0; s.player.boost = 6; s.effectRoll = () => 0; s.runTurn({ ...window.MOVES.glovePunch, priority: 9 });');
    await waitForMenu(page, 'choice');
    await press(page, 'z');                     // Sonic komt erin
    await waitForMenu(page, 'command');
    const r = await st();
    expect(r.active).toBe('sonic');
    expect(r.stun).toBe(1);                      // 2 beurten, de vijand sloeg er meteen één over
    expect(r.sabotage).toBe(2);
    expect(errors).toEqual([]);
  });

  test('Knuckles: Knuckle Punch hits 2-5 times, and every hit he lands raises his ATK', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles', 'tails']);
    await setup(page, `
      s.player.boost = 6; s.player.hp = 9999; s.enemy.hp = 9999; s.dodgeRoll = () => 1;
      s.pickEnemyMove = () => window.MOVES.chargeUp;
      window.__hits = 0;
      const orig = s.doAttack.bind(s);
      s.doAttack = (a, t, m, al, again) => { if (m.id === 'drillPunch') window.__hits++; return orig(a, t, m, al, again); };
      s.runTurn(window.MOVES.drillPunch);`);
    await expect.poll(async () => (await battle(page)).menu, { timeout: 20_000 }).not.toBe('command');
    await waitForMenu(page, 'command');
    const r = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { hits: (window as any).__hits, atk: s.player.stages.atk, x: s.hero.x }; });
    expect(r.hits).toBeGreaterThanOrEqual(2);
    expect(r.hits).toBeLessThanOrEqual(5);
    expect(r.atk).toBe(r.hits);
    expect(r.x).toBe(118);                       // na de laatste klap weer thuis
    expect(errors).toEqual([]);
  });

  test('holding C shows the stat cards, letting go hides them', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await page.keyboard.down('c');
    await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Battle').statsLayer.visible)).toBe(true);
    await page.keyboard.up('c');
    await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Battle').statsLayer.visible)).toBe(false);
  });

  test('Chao Cheer heals the teammate you pick', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.party[2].hp = 1; s.party[2].boost = 0; s.enemy.hp = 9999; s.player.boost = 6; s.runTurn(window.MOVES.chaoCheer, s.party[2]);');
    await waitForMenu(page, 'command');
    const mate = await page.evaluate(() => { const m = (window as any).game.scene.getScene('Battle').party[2]; return { hp: m.hp, boost: m.boost }; });
    expect(mate.hp).toBeGreaterThan(1);
    expect(mate.boost).toBe(1);   // Chao Cheer geeft ook 1 Boost
  });

  test('character select: C shows what a character can do', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await toCharacterSelect(page);
    const open = () => page.evaluate(() => !!(window as any).game.scene.getScene('CharSelect').detail);
    await press(page, 'c');
    expect(await open()).toBe(true);
    await press(page, 'ArrowDown');
    expect(await open()).toBe(true);
    await press(page, 'x');
    expect(await open()).toBe(false);
    expect(await activeScenes(page)).toContain('CharSelect');
    expect(errors).toEqual([]);
  });

  test('every ultimate plays its cut-in and animation without errors', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    for (const id of ['sonic', 'tails', 'knuckles', 'amy', 'cream', 'shadow']) {
      await setup(page, `
        const F = s.player.constructor;
        const f = s.party.find(x => x.def.id === '${id}') ?? new F('${id}', 30);
        if (!s.party.includes(f)) s.party[2] = f;
        s.player = f; s.player.level = 30; s.player.boost = 6; s.player.hp = s.player.maxHp; s.enemy.hp = 99999;
        s.runTurn(window.MOVES[s.player.def.ultimate]);
      `);
      await expect.poll(async () => (await battle(page)).menu, { timeout: 30_000 }).not.toBe('command');
      await waitForMenu(page, 'command');
    }
    expect(errors).toEqual([]);
  });

  test('I mid-run opens the team kits; arrows switch teammates', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await press(page, 'i');
    await expect.poll(() => activeScenes(page)).toContain('Team');
    const idx = () => page.evaluate(() => (window as any).game.scene.getScene('Team').index);
    expect(await idx()).toBe(0);
    await press(page, 'ArrowRight');
    expect(await idx()).toBe(1);
    await press(page, 'i');
    await expect.poll(() => activeScenes(page)).not.toContain('Team');
    await waitForMenu(page, 'command');
    expect(errors).toEqual([]);
  });

  test('wave 10: Eggman in the Egg Hammer 3; Master Emerald Shard takes 20% more damage until the first emerald', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails']);
    await setup(page, "s.wave = 10; s.relics = ['masterShard']; s.emeralds = 0; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.enemy.def.id, s.machine?.name, s.enemy.segments, s.relicDmgBonus(s.player), s.enemy.type, s.enemy.rule?.id, s.enemy.counters]; })).toEqual(['eggman', 'Egg Hammer 3', 4, 0.8, 'power', 'hammerDown', []]);
    // dezelfde klap met en zonder emerald (vaste schade: een deel van je max HP)
    const hurt = async (emeralds: number) => {
      await turn(page, `s.emeralds = ${emeralds}; s.dodgeRoll = () => 1; s.player.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.eggMissile, accuracy: 1000, fixedFrac: 0.5 }); s.runTurn({ ...window.MOVES.chaosControl, power: 0, accuracy: 0, cost: 0, priority: 9, selfStages: undefined });`);
      return 9999 - await page.evaluate(() => (window as any).game.scene.getScene('Battle').player.hp);
    };
    const without = await hurt(0), withOne = await hurt(1);
    expect(without).toBe(Math.ceil(withOne * 1.2));
    await setup(page, "s.enemy.hp = 1; s.enemy.segments = 0; s.runTurn({ ...window.MOVES.homingAttack, accuracy: 1000, priority: 9, power: 900, cost: 0 });");
    await waitForMenu(page, 'reward');
    expect(errors).toEqual([]);
  });

  test('wave 10, Hammer Down: two charge turns at half damage, a slam that KOs, a repair, and a stun that resets it', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.party.forEach(f => { f.level = 10; f.hp = f.maxHp; }); s.wave = 10; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    const step = () => get<unknown[]>('[s.enemy.rule.phase, s.enemy.rule.turn, s.enemy.rule.pose, s.foe.anims.currentAnim.key]');
    expect(await step()).toEqual(['charge', 1, 1, 'eb_hammer3_idle1']);
    // (een zwakke aanval die altijd raakt)
    const hit = "s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 10 });";
    const round = (js = hit) => turn(page, js);
    // twee beurten opladen: hij doet niks terug
    await setup(page, 's.enemy.segments = 0;');
    await round();
    expect(await step()).toEqual(['charge', 2, 2, 'eb_hammer3_idle2']);
    await round();
    expect(await step()).toEqual(['slam', 2, 3, 'eb_hammer3_idle3']);
    expect(await get('[s.player.hp === s.player.maxHp, !!s.intentFx]')).toEqual([true, true]);
    // een stun: de hamer valt, en hij begint opnieuw
    await round("s.enemy.stun = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });");
    expect(await step()).toEqual(['charge', 1, 1, 'eb_hammer3_idle1']);
    expect(await get('[s.player.fainted, s.enemy.stun, !!s.intentFx]')).toEqual([false, 0, false]);
    // en dan toch de klap: KO, hoeveel HP hij ook had
    await round(); await round();
    await setup(page, `s.pickTeammate = () => Promise.resolve(1); ${hit}`);
    await expect.poll(() => get<string>('s.player.def.id'), { timeout: 30_000 }).toBe('tails');
    await waitForMenu(page, 'command');
    expect(await get('[s.party[0].hp, s.party[1].hp === s.party[1].maxHp]')).toEqual([0, true]);
    expect(await step()).toEqual(['heal', 2, 0, 'eb_hammer3_idle0']);
    // de beurt erna repareert Eggman hem: 25% HP erbij
    await setup(page, 's.enemy.hp = Math.round(s.enemy.maxHp * 0.4);');
    await turn(page, "s.runTurn({ ...window.MOVES.spinAttack, power: 0, accuracy: 0 });");
    expect(await get('s.enemy.hp - Math.round(s.enemy.maxHp * 0.4) - Math.ceil(s.enemy.maxHp * 0.25)')).toBe(0);
    expect(await step()).toEqual(['charge', 1, 1, 'eb_hammer3_idle1']);
    // niets maakt de klap zachter: geen schild, geen relic, en ook Knuckles blijft niet op 1 HP staan. Guard houdt hem wel tegen
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.switchTo(s.party[2]); });
    const slam = (js: string) => page.evaluate(async js => {
      const s = (window as any).game.scene.getScene('Battle'), f = s.player;
      f.hp = f.maxHp; f.guarding = false;
      new Function('s', 'f', js)(s, f);
      await s.doAttack(s.enemy, f, (window as any).MOVES.hammerDown);
      return f.hp / f.maxHp;
    }, js);
    expect(await slam("f.guarding = true; f.guardMove = 'guard';")).toBe(1);
    expect(await slam("s.relics = ['bubbleShield', 'phantomRuby']; s.rv.shield = true; s.waveShield = true; s.buffs.guardTurns = 3; f.chaoGuard = true; f.sashUsed = false; f.shieldHp = 30; f.stages.def = 6; s.surviveRoll = () => 0; s.enemy.soothed = true;")).toBe(0);
    expect(await get('[s.rv.shield, s.player.chaoGuard, s.player.sashUsed, s.player.shieldHp]')).toEqual([true, true, false, 30]);   // (en er gaat niets aan op)
    expect(errors).toEqual([]);
  });

  test('small neutral relics: Dash Panel, Star Post, Fake Emerald, Discount Card, Scarf, Antidote, Goggles, Fishing Rod', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    const win = "s.dodgeRoll = () => 1; s.enemy.hp = 1; s.enemy.segments = 0; s.runTurn({ ...window.MOVES.homingAttack, accuracy: 1000, priority: 9, power: 900, cost: 0 });";
    // Fake Emerald: alleen een berg rings
    const rings = await get<number>('s.rings');
    await setup(page, "s.gainRelic('fakeEmerald');");
    await expect.poll(() => get<number>('s.rings')).toBeGreaterThan(rings + 100);
    expect(await get('[s.emeraldPower(), s.relics]')).toEqual([0, ['fakeEmerald']]);
    // Antidote: gif 2 in plaats van 3 (en dezelfde beurt telt al 1 af); Goggles: raakt altijd, ook met 0% kans
    await turn(page, "s.relics = ['antidote', 'ridersGoggles']; s.dodgeRoll = () => 1; s.rv.goggles = true; s.enemy.hp = 9999; s.enemy.segments = 0; s.player.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.stingShot, accuracy: 1000 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0 });");
    expect(await get<number>('s.enemy.hp')).toBeLessThan(9999);
    expect(await get('[s.player.poison, s.rv.goggles]')).toEqual([1, false]);
    // rival: Dash Panel +1 Boost; Star Post geneest 15%
    await setup(page, "s.player.cleanse(); s.relics = ['dashPanel', 'starPost']; s.player.boost = 2; s.wave = 15; s.forceRival = true; s.pickRival = () => 'amy'; s.menu = 'busy'; s.chooseRelic = () => Promise.resolve(undefined); s.offerRivalJoin = () => Promise.resolve(); s.startWave();");
    await noSwitch(page);
    expect(await get<number>('s.player.boost')).toBe(3);
    const before = await get<number>('s.party[1].hp = 5');
    await setup(page, win);
    await waitForMenu(page, 'reward');
    expect(await get('s.party[1].hp')).toBe(before + Math.ceil(await get<number>('s.party[1].maxHp') * 0.15));
    // Discount Card: 20% goedkoper dan normaal; Fishing Rod: na een boss iets in de tas; Scarf: 7 beurten in de kou
    // (grooveRoll: in Music Plant kan een valse noot de beurt kosten, en de zone van wave 30 is hier toeval)
    const price = await get<number>('s.shopItems[0].price');
    await setup(page, "s.grooveRoll = () => {}; s.relics = ['discountCard', 'fishingRod', 'winterScarf']; s.bag = {}; s.wave = 30; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await get('[s.frostMax(), s.player.cold]')).toEqual([7, 7]);
    await setup(page, win);
    await waitForMenu(page, 'reward');
    expect(await get('Object.values(s.bag).reduce((a, b) => a + b, 0)')).toBe(1);
    expect(price).toBeGreaterThan(0);
    const [now, full] = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); const a = s.shopItems[0].price; s.relics = []; s.openRewards(); return [a, s.shopItems[0].price]; });
    expect(now).toBe(Math.ceil(full * 0.8));
    expect(errors).toEqual([]);
  });

  test('B opens the zone panel; quitting in the middle of a duo does not break the next run', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails']);
    const panel = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').zonePanel.open);
    await press(page, 'b');
    await expect.poll(panel).toBe(true);
    await press(page, 'b');
    await expect.poll(panel).toBe(false);
    await setup(page, "s.forceDuo = true; s.wave = 12; s.menu = 'busy'; s.startWave();");
    await waitForMenu(page, 'command');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').duo)).toBe(true);
    await setup(page, 's.teamGauge = 9;');
    // (met accolades: zonder geeft scene.start een groot Phaser-object terug, en dat kopiëren kost Playwright seconden)
    await page.evaluate(() => { (window as any).game.scene.getScene('Battle').scene.start('Title', { toMenu: true }); });
    await expect.poll(() => activeScenes(page)).toContain('Title');
    await startBattleWith(page, ['sonic', 'tails']);
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').duo)).toBe(false);
    // (een nieuwe run begint met een lege team-meter)
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').teamGauge)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('KO teammates stay down until the zone boss is beaten', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.party[1].hp = 0; s.wave = 10; s.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');  // Homing Attack wins the "boss" wave
    await waitForMenu(page, 'reward');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').party[1].hp)).toBeGreaterThan(0);
  });

  test('every boss heals the whole team fully, KO too; a main boss (wave 20) also gives 3+ Boost', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    const team = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').party.map((f: any) => ({ hp: f.hp, max: f.maxHp, boost: f.boost })));
    await setup(page, 's.party[1].hp = 1; s.wave = 10; s.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');
    await waitForMenu(page, 'reward');
    let t = await team();
    expect(t.map(f => f.hp)).toEqual(t.map(f => f.max));
    // party view during rewards: I opens the team screen
    await press(page, 'i');
    await expect.poll(() => activeScenes(page)).toContain('Team');
    await press(page, 'x');
    await expect.poll(() => activeScenes(page)).not.toContain('Team');
    await fixReward(page);
    await press(page, 'z');
    await throughFactory(page);                 // Route 99 clear, into Leaf Forest
    await waitForMenu(page, 'choice');          // "Will you switch characters?"
    await press(page, 'ArrowDown', 'z');        // No
    await waitForMenu(page, 'command');
    await setup(page, 's.party[1].hp = 0; s.party[0].boost = 2; s.wave = 20; s.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');
    // na een main boss eerst een Eggman-relic (niet over te slaan)
    await waitForMenu(page, 'relic');
    await press(page, 'z');
    await waitForMenu(page, 'reward');
    t = await team();
    expect(t.map(f => f.hp)).toEqual(t.map(f => f.max));
    expect(t.every(f => f.boost >= 3)).toBe(true);
  });

  test('a Revive from the bag brings a KO teammate back', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.party[1].hp = 0; s.bag.revive = 1; s.enemy.hp = 9999;');
    await press(page, 'ArrowDown', 'z');        // Items
    await waitForMenu(page, 'bag');
    await press(page, 'z');                     // Revive
    await waitForMenu(page, 'choice');
    await press(page, 'z');                     // the only KO teammate: Tails
    await waitForMenu(page, 'command');
    const s = await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { hp: b.party[1].hp, max: b.party[1].maxHp, left: b.bag.revive }; });
    expect(s.hp).toBe(Math.ceil(s.max / 2));
    expect(s.left).toBe(0);
  });

  test('test mode (?test): everyone unlocked, hotkeys work, nothing is saved', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page, '/?test');
    await startRun(page);
    const level = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').player.level);
    const start = await level();
    await press(page, '2');
    await waitForMenu(page, 'command');
    await press(page, '1');
    await expect.poll(async () => (await battle(page)).boost).toBe(6);
    expect(await level()).toBe(start + 10);
    expect(await page.evaluate(() => localStorage.getItem('sonicrogue_run'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('sonicrogue_unlocked'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('Amy below half HP: Tornado Hammer wins the wave but she goes down, and the next teammate steps in', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, `s.switchTo(s.party[2]).then(() => {
      s.player.level = 30; s.player.boost = 6; s.player.hp = Math.floor(s.player.maxHp * 0.4); s.enemy.hp = 1;
      s.runTurn(window.MOVES.tornadoHammer);
    });`);
    await waitForMenu(page, 'choice');            // "Who goes next?"
    await press(page, 'z');
    await waitForMenu(page, 'reward');
    const st = await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { active: b.player.def.id, amyHp: b.party[2].hp }; });
    expect(st.amyHp).toBe(0);
    expect(st.active).not.toBe('amy');
    expect(errors).toEqual([]);
  });

  test('Amy: a crit with Hammer Twirl heals her and costs no HP', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, `s.switchTo(s.party[2]).then(() => {
      s.player.hp = 10; s.player.boost = 6; s.player.stages.atk = 2; // ATK +2: altijd crit
      s.enemy.hp = 9999; s.enemy.stun = 5;                           // de vijand kan niks terugdoen
      s.runTurn(window.MOVES.hammerTwirl);
    });`);
    await expect.poll(async () => (await battle(page)).menu, { timeout: 20_000 }).not.toBe('command');
    await waitForMenu(page, 'command');
    const amy = await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { hp: b.player.hp, max: b.player.maxHp }; });
    expect(amy.hp).toBe(10 + Math.ceil(amy.max * 0.25));
    expect(errors).toEqual([]);
  });

  test('Knuckles: Guard blocks and counters hard, hits raise his ATK, Maximum Heat powers up and dives', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles', 'tails']);
    await setup(page, `
      s.player.boost = 6; s.enemy.hp = 9999; s.dodgeRoll = () => 1;
      s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000 });
      window.__moves = [];
      const orig = s.doAttack.bind(s);
      s.doAttack = (a, t, m, al, again) => { window.__moves.push(m.id); return orig(a, t, m, al, again); };
      s.runTurn(window.MOVES.guard);`);
    await expect.poll(async () => (await battle(page)).menu, { timeout: 20_000 }).not.toBe('command');
    await waitForMenu(page, 'command');
    const k = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { moves: (window as any).__moves, hp: s.player.hp, max: s.player.maxHp, atk: s.player.stages.atk, foeHp: s.enemy.hp, canGuard: s.player.canUse((window as any).MOVES.guard) }; });
    let r = await k();
    expect(r.moves).toEqual(['guard', 'bodyCheck', 'guardCounter']);   // geblokt, en hard terug
    expect(r.hp).toBe(r.max);
    expect(r.atk).toBe(1);
    expect(r.foeHp).toBeLessThan(9999);
    expect(r.canGuard).toBe(false);                                      // niet twee keer achter elkaar
    // Maximum Heat: opladen, geraakt worden (counter + ATK), en de beurt erna vanzelf duiken
    await setup(page, 's.player.boost = 6; window.__moves = []; s.runTurn(window.MOVES.maximumHeat);');
    await expect.poll(async () => (await k()).moves.includes('heatDive'), { timeout: 30_000 }).toBe(true);
    await waitForMenu(page, 'command');
    r = await k();
    expect(r.moves).toContain('counterPunch');                           // geraakt tijdens het opladen: zwakke counter
    expect(r.moves.indexOf('maximumHeat')).toBeLessThan(r.moves.indexOf('heatDive'));
    expect(r.atk).toBeLessThanOrEqual(2);                                // de duik maakte zijn ATK op; de duik zelf (+1, Guardian) en een klap erna (+1) tellen weer
    expect(errors).toEqual([]);
  });

  test('Amy at ATK +6: Lucky Swing can swing the same attack again, and crits cost her no HP', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, `s.switchTo(s.party[2]).then(() => {
      s.player.hp = s.player.maxHp; s.player.stages.atk = 6;
      s.enemy.hp = 9999; s.enemy.stun = 5;
      s.extraRoll = () => 0;                                    // de extra klap komt altijd
      window.__swings = [];
      const orig = s.doAttack.bind(s);
      s.doAttack = (a, t, m, al, again) => { window.__swings.push([m.id, again]); return orig(a, t, m, al, again); };
      s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });
    });`);
    await expect.poll(async () => (await battle(page)).menu, { timeout: 20_000 }).not.toBe('command');
    await waitForMenu(page, 'command');
    const r = await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { swings: (window as any).__swings, hp: b.player.hp, max: b.player.maxHp }; });
    expect(r.swings.map(([m, again]) => [m, again ?? false])).toEqual([['spinAttack', false], ['spinAttack', 'lucky']]);
    expect(r.hp).toBe(r.max);   // crits kosten geen HP meer
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').pBox.speedTag.text)).toBe('CRIT 2x +30%');
    expect(errors).toEqual([]);
  });

  test('rewards: tiered cards; a Level Capsule and a shop item ask who gets it, and you can go back', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, 's.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');
    await waitForMenu(page, 'reward');
    const tiers = await page.evaluate(() => (window as any).game.scene.getScene('Battle').rewardChoices.map((r: { tier: string }) => r.tier));
    expect(tiers).toHaveLength(3);
    await setup(page, "s.rewardChoices[s.cursor] = window.REWARDS.find(r => r.id === 'level');");
    const picking = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').relicPick);
    await page.waitForTimeout(1500);              // (de laatste rings uit de wave vliegen nog naar de teller)
    // shop (links): Health Ring > terug kost niks, daarna naar Tails
    await setup(page, 's.party[1].hp = 1; s.rings = 500; s.bag = {};');
    const st = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { rings: s.rings, hp: s.party[1].hp, row: s.rewardRow }; });
    await press(page, 'ArrowLeft', 'ArrowUp', 'ArrowUp');
    await setup(page, 's.cursor = 0; s.refreshCursor();');
    expect((await st()).row).toBe(1);
    await press(page, 'z');
    await expect.poll(picking).toBe(true);
    await press(page, 'x');
    await waitForMenu(page, 'reward');
    expect(await st()).toMatchObject({ rings: 500, hp: 1 });
    await press(page, 'z');
    await expect.poll(picking).toBe(true);        // de cursor staat al op Tails (de rest is vol)
    await press(page, 'z');
    await waitForMenu(page, 'reward');
    expect((await st()).hp).toBeGreaterThan(1);
    expect((await st()).rings).toBeLessThan(500);
    // de reward (rechts): Level Capsule voor Tails
    await press(page, 'ArrowRight');
    await setup(page, "s.rewardChoices[0] = window.REWARDS.find(r => r.id === 'level'); s.cursor = 0;");
    await press(page, 'z');
    await expect.poll(picking).toBe(true);        // "Who gets the Level Capsule?"
    await press(page, 'ArrowRight', 'z');         // Tails
    await waitForMenu(page, 'choice');            // then the switch question of wave 2
    const lv = await page.evaluate(() => (window as any).game.scene.getScene('Battle').party.map((f: { level: number }) => f.level));
    expect(lv).toEqual([5, 6, 5]);
    expect(errors).toEqual([]);
  });

  test('rewards: no move cards (moves come from the training), a relic trade, and Chaos Echo hits again', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    const get = <T,>(code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code) as Promise<T>;
    await setup(page, "s.relics = ['spring']; s.enemy.hp = 1;");
    await press(page, 'z', 'ArrowRight', 'z');
    await waitForMenu(page, 'reward');
    // (sinds 19 dec 2026 koop je moves in de training van de Sonic Factory: er zijn geen move-kaarten meer tussen de rewards)
    expect(await get<boolean>("s.rewardChoices.some(r => r.upgrade) || window.REWARDS.some(r => r.id === 'attackUp')")).toBe(false);
    await fixReward(page);
    await press(page, 'z');
    await waitForMenu(page, 'choice');            // wissel-vraag van wave 2
    // Chaos Echo: een gewone aanval raakt twee keer
    await press(page, 'ArrowDown', 'z');
    await waitForMenu(page, 'command');
    await setup(page, "s.buffs.echo = true; s.enemy.level = 50; s.enemy.hp = s.enemy.maxHp; s.enemy.evade = 0; s.__hits = 0; const d = s.doAttack.bind(s); s.doAttack = (...a) => { if (a[0] === s.player) s.__hits++; return d(...a); }; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });");
    await waitForMenu(page, 'command');
    expect(await get<number>('s.__hits')).toBe(2);
    // Rouge's Trade
    await setup(page, 's.enemy.hp = 1; s.enemy.segments = 0; s.buffs.echo = false; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });');
    await waitForMenu(page, 'reward');
    await setup(page, "s.rewardRow = 0; s.rewardChoices[s.cursor] = window.REWARDS.find(r => r.id === 'trade');");
    await press(page, 'z');
    await expect.poll(() => get<boolean>('!!s.relicPick')).toBe(true);
    await press(page, 'z');
    await waitForMenu(page, 'choice');
    expect(await get<string[]>('s.relics')).toHaveLength(1);
    expect(await get<string[]>('s.relics')).not.toContain('spring');
    expect(errors).toEqual([]);
  });

  test('Sonic: Super Sonic lasts 3 turns after an extra turn; Homing Mark, Sonic Wind and Baton Dash do their thing', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'amy']);
    const get = <T,>(code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code) as Promise<T>;
    const turn = async (id: string, pre = '') => {
      await setup(page, `${pre}; s.__foeActs = 0; s.enemy.hp = s.enemy.maxHp; s.player.hp = s.player.maxHp; s.runTurn(window.MOVES['${id}']);`);
      for (let i = 0; i < 200; i++) { const m = await get<string>('s.menu'); if (m === 'choice') await press(page, 'z'); else if (m === 'command' && i > 2) break; await page.waitForTimeout(150); }
      await waitForMenu(page, 'command');
    };
    // (veel HP: de finisher van Super Sonic slaat hem anders KO)
    await setup(page, "s.player.level = 40; s.enemy.level = 80; Object.defineProperty(s.enemy, 'maxHp', { get: () => 9999 }); s.player.swaps.lightSpeed = 'superSonic'; s.dodgeRoll = () => 1; const d = s.foeAttack.bind(s); s.foeAttack = (...a) => { s.__foeActs++; return d(...a); }; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, power: 1 });");
    // de transformatie: SPD +2 en de vijand komt er niet tussen
    await turn('superSonic', 's.player.boost = 6');
    expect(await get('[s.player.form, s.player.formTurns, s.player.stages.spd, s.player.stages.atk, s.player.moves.join(), s.__foeActs, s.player.boost]')).toEqual(['superSonic', 3, 2, 1, 'superDash', 0, 0]);
    // elke beurt harder: de schade loopt op
    const damage: number[] = [];
    const dash = async () => { await turn('superDash'); damage.push(await get('s.enemy.maxHp - s.enemy.hp')); };
    await dash();
    expect(await get('[s.player.formTurns, s.player.stages.spd, s.player.stages.atk, s.__foeActs]')).toEqual([2, 4, 2, 1]);
    await dash();
    expect(await get('[s.player.formTurns, s.player.stages.spd, s.player.stages.atk]')).toEqual([1, 6, 3]);
    await dash();
    expect(damage[1]).toBeGreaterThan(damage[0]);
    expect(damage[2]).toBeGreaterThan(damage[1]);
    expect(await get('[s.player.form, s.player.moves.length]')).toEqual(['', 4]);
    // Sonic Wind blaast verhogingen weg, verlagingen blijven
    await turn('sonicWind', 's.player.boost = 6; s.enemy.stages = { atk: 3, def: -1, spd: 0, acc: 0 }');
    expect(await get('[s.enemy.stages.atk, s.enemy.stages.def]')).toEqual([0, -1]);
    // Homing Mark: het vizier blijft staan, SPD +1
    await turn('homingMark', 's.player.boost = 6; s.player.stages.spd = 0');
    expect(await get('[s.enemy.markedBy, s.player.stages.spd]')).toEqual(['sonic', 1]);
    // Baton Dash: Tails komt erin met Sonics verhogingen
    await turn('batonDash', 's.player.boost = 6; s.player.stages = { atk: 1, def: -2, spd: 3, acc: 0 }');
    expect(await get('[s.player.def.id, s.player.stages.atk, s.player.stages.def, s.player.stages.spd]')).toEqual(['tails', 1, 0, 3]);
    // en zijn aanval gebruikt het vizier op
    await turn('spinAttack', 's.enemy.evade = 0');
    expect(await get('s.enemy.markedBy')).toBe('');
    expect(errors).toEqual([]);
  });

  test('Tails: Spare Battery charges a teammate, Magic Hand hands over raises, Thunder Field wears the enemy down', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['tails', 'sonic', 'amy']);
    const get = <T,>(code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code) as Promise<T>;
    const turn = async (id: string, pre = '') => {
      await setup(page, `${pre}; s.enemy.hp = s.enemy.maxHp; s.player.hp = s.player.maxHp; s.runTurn({ ...window.MOVES['${id}'], accuracy: 1000 });`);
      for (let i = 0; i < 200; i++) { const m = await get<string>('s.menu'); if (m === 'choice') await press(page, 'z'); else if (m === 'command' && i > 2) break; await page.waitForTimeout(150); }
      await waitForMenu(page, 'command');
    };
    await setup(page, "s.player.level = 40; s.enemy.level = 80; s.enemy.traits = []; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0 });");
    // Spare Battery: alleen Sonic heeft nog plek op zijn meter
    await turn('spareBattery', 's.player.boost = 0; s.party[1].boost = 2; s.party[2].boost = 6');
    expect(await get('[s.player.boost, s.party[1].boost, s.party[2].boost]')).toEqual([1, 3, 6]);
    // Twin Tails: twee klappen, dus twee keer Sabotage
    await turn('twinTails', 's.enemy.stages = { atk: 0, def: 0, spd: 0, acc: 0 }');
    expect(await get('s.enemy.stages.atk + s.enemy.stages.def + s.enemy.stages.spd')).toBe(-2);
    // Thunder Field: elke beurt een stat omlaag, en niks omhoog
    await turn('thunderField', 's.player.boost = 6; s.enemy.stages = { atk: 0, def: 0, spd: 0, acc: 0 }');
    expect(await get('[s.enemy.shocked, s.enemy.stages.atk + s.enemy.stages.def + s.enemy.stages.spd, s.fields.size]')).toEqual([3, -2, 1]);
    expect(await get("(s.enemy.raise('atk', 3), s.enemy.stages.atk <= 0)")).toBe(true);
    // Magic Hand: de verhogingen gaan naar wie erin komt (Sonic)
    await turn('magicHand', 's.enemy.shocked = 0; s.player.boost = 6; s.enemy.stages = { atk: 2, def: 1, spd: -1, acc: 0 }');
    expect(await get('[s.player.def.id, s.player.stages.atk, s.player.stages.def, s.enemy.stages.atk <= 0, s.enemy.stages.def <= 0, s.fields.size]')).toEqual(['sonic', 2, 1, true, true, 0]);
    expect(errors).toEqual([]);
  });

  test('Amy: Lucky Card, the Cheer Hammer gift, Hammer Storm, Team Twirl and All In do their thing', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['amy', 'sonic', 'tails']);
    const get = <T,>(code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code) as Promise<T>;
    const turn = async (id: string, pre = '') => {
      await setup(page, `s.enemy.hp = s.enemy.maxHp; s.player.hp = s.player.maxHp; s.player.stages = { atk: 0, def: 0, spd: 0, acc: 0 }; ${pre}; s.runTurn({ ...window.MOVES['${id}'], accuracy: 1000 });`);
      for (let i = 0; i < 200; i++) { const m = await get<string>('s.menu'); if (m === 'choice') await press(page, 'z'); else if (m === 'command' && i > 2) break; await page.waitForTimeout(150); }
      await waitForMenu(page, 'command');
    };
    await setup(page, "s.player.level = 40; s.enemy.level = 99; s.enemy.traits = []; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0 });");
    // volle HP en volle Boost: dan blijft alleen de ATK-kaart over
    await turn('luckyCard', 's.player.boost = 6');
    expect(await get('[s.player.stages.atk, s.player.boost]')).toEqual([1, 6]);
    // Hammer Storm: bij ATK +2 altijd een crit, dus 1 Boost terug
    await turn('hammerStorm', 's.player.boost = 4; s.player.stages.atk = 2');
    expect(await get('s.player.boost')).toBe(3);
    // Team Twirl: de bank geneest ook
    await turn('teamTwirl', 's.player.boost = 4; s.party[1].hp = 1; s.player.hp = 1');
    expect(await get('[s.party[1].hp > 1, s.player.hp > 1, s.party[2].hp === s.party[2].maxHp]')).toEqual([true, true, true]);
    // Cheer Hammer: het cadeautje wacht op de volgende teamgenoot
    await turn('cheerHammer', 's.player.boost = 4');
    expect(await get('[s.player.stages.atk, s.gift, !!s.giftBox]')).toEqual([1, 1, true]);
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.switchTo(s.party[1]).then(() => s.switchTo(s.party[0])); });
    expect(await get('[s.party[1].stages.atk, s.gift, !!s.giftBox, s.player.def.id]')).toEqual([0, 0, false, 'amy']);
    // All In: 1 HP over, en een KO geeft de helft terug
    await turn('allIn', 's.player.boost = 6; s.enemy.level = 100');
    expect(await get('s.player.hp')).toBe(1);
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); s.enemy.hp = 1; s.player.hp = s.player.maxHp; return s.doAttack(s.player, s.enemy, (window as any).MOVES.allIn); });
    expect(await get('s.player.hp >= s.player.maxHp * 0.5 && s.player.hp < s.player.maxHp * 0.6')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('Shadow: Shared Chaos, Chaos Focus, Blood Chaos, Chaos Snap, Chaos Rift and Super Shadow do their thing', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['shadow', 'sonic', 'tails']);
    const get = <T,>(code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code) as Promise<T>;
    const turn = async (id: string, pre = '') => {
      await setup(page, `s.enemy.hp = s.enemy.maxHp; s.player.hp = s.player.maxHp; s.player.stages = { atk: 0, def: 0, spd: 0, acc: 0 }; ${pre}; s.runTurn({ ...window.MOVES['${id}'], accuracy: 1000 });`);
      for (let i = 0; i < 200; i++) { const m = await get<string>('s.menu'); if (m === 'choice') await press(page, 'z'); else if (m === 'command' && i > 2) break; await page.waitForTimeout(150); }
      await waitForMenu(page, 'command');
    };
    await setup(page, "s.player.level = 40; s.enemy.level = 99; s.enemy.traits = []; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0 });");
    // Shared Chaos: 3-6 voor hem, 2 voor de bank
    await turn('sharedChaos', 's.player.boost = 0; s.party[1].boost = 1; s.party[2].boost = 5');
    expect(await get('[s.player.boost >= 3, s.party[1].boost, s.party[2].boost]')).toEqual([true, 3, 6]);
    // Chaos Focus: blijft staan tot zijn volgende aanval
    await turn('chaosFocus', 's.player.boost = 0');
    expect(await get('[s.player.focused, s.player.boost >= 4]')).toEqual([true, true]);
    await turn('spinAttack');
    expect(await get('[s.player.focused, s.lastCrit]')).toEqual([false, true]);
    // Blood Chaos: volle meter, ATK +2, kost 10% HP
    await turn('bloodChaos', 's.player.boost = 0');
    expect(await get('[s.player.boost, s.player.stages.atk, s.player.maxHp - s.player.hp === Math.ceil(s.player.maxHp * 0.1)]')).toEqual([6, 2, true]);
    // Chaos Snap: de vijand verliest zijn beurt (en geen fouten)
    await turn('chaosSnap', 's.player.boost = 6');
    expect(await get('s.player.boost')).toBe(2);
    // Chaos Rift: Shadow wisselt, en de vijand blijft gemarkeerd voor de volgende
    await turn('chaosRift', 's.player.boost = 6; s.enemy.evade = 0');
    expect(await get('[s.player.def.id !== "shadow", s.enemy.markedBy]')).toEqual([true, 'shadow']);
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.switchTo(s.party[0]); });
    // Super Shadow: drie beurten, elke keer een andere aanval, en ATK erbij
    await turn('superShadow', "s.player.swaps.superBarrage = 'superShadow'; s.player.boost = 6");
    expect(await get('[s.player.form, s.player.formTurns, s.player.stages.atk, s.player.moves.join()]')).toEqual(['superShadow', 3, 2, 'chaosNightmare']);
    const nightmare = () => turn('chaosNightmare', 'const keep = s.player.stages.atk; s.player.stages.atk = keep');
    await nightmare();
    expect(await get('s.player.formTurns')).toBe(2);
    await nightmare();
    await nightmare();
    expect(await get('[s.player.form, s.player.moves.length, s.hero.texture.key]')).toEqual(['', 4, 'shadow']);
    expect(errors).toEqual([]);
  });

  test('after a zone boss: normal rewards, and in the Sonic Factory you train a move with a Training Ticket', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    const get = <T,>(code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code) as Promise<T>;
    // de rewards van de zone-boss (wave 10): gewone kaarten, geen nieuwe moves meer
    await setup(page, "s.menu = 'busy'; s.wave = 10; s.cmdLayer.setVisible(false); s.buffs.trainTickets = 1; s.openRewards();");
    await waitForMenu(page, 'reward');
    expect(await get<boolean>("s.rewardChoices.some(r => r.upgrade || r.id === 'keepMoves')")).toBe(false);
    const rings = await get<number>('s.rings');
    // overslaan: wave 11, eerst de Factory; daar TRAIN (V), Sonic's Attack, de eerste nieuwe, met het ticket
    await setup(page, 's.skipReward()');
    await expect.poll(() => activeScenes(page), { timeout: 30_000 }).toContain('Factory');
    await page.waitForTimeout(400);
    // met een ticket: TRAIN met een gouden rand en het witte pijltje onder de pipe
    const marks = () => page.evaluate(() => { const f = (window as any).game.scene.getScene('Factory'); return [f.zones.btns[0].label, !!f.zones.btns[0].mark, !!f.ticketArrow]; });
    expect(await marks()).toEqual(['TRAIN', true, true]);
    await press(page, 'v');
    await press(page, 'z', 'z');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Factory').training?.confirm)).toBe(true);
    await press(page, 'z');
    expect(await get<string[]>('s.party[0].moves')).toContain('quickStep');
    // te weinig rings voor de volgende (Bounce Attack): de pagina schudt en het uitlegvak zegt NOT ENOUGH RINGS, er verandert niks
    const wallet = (rings?: number) => page.evaluate(r => { const w = (window as any).game.scene.getScene('Factory').d.train.wallet; const was = w.rings; if (r !== undefined) w.rings = r; return was; }, rings);
    const had = await wallet(0);
    await press(page, 'ArrowDown', 'z');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Factory').training?.note?.title)).toBe('NOT ENOUGH RINGS');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Factory').training?.confirm)).toBe(false);
    expect(await get<string[]>('s.party[0].moves')).toContain('quickStep');
    await wallet(had);
    await press(page, 'x', 'x');
    // (de training betaalt uit de portemonnee van de Factory; het gevecht leest die terug als je de Factory uit gaat)
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Factory').d.train.wallet.tickets.train)).toBe(0);
    expect(await marks()).toEqual(['TRAIN', false, false]);
    await press(page, 'b');
    await page.waitForTimeout(450);
    await press(page, 'z');
    await expect.poll(() => activeScenes(page), { timeout: 15_000 }).not.toContain('Factory');
    expect(await get<number>('s.buffs.trainTickets')).toBe(0);
    expect(await get<number>('s.rings')).toBe(rings);
    expect(await get<string[]>('s.party[0].owned')).toEqual(['quickStep']);
    expect(errors).toEqual([]);
  });

  test('Half Damage (Guardian Cheer), the Shield relic, and Invincibility makes the first attack miss', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    const hp = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').player.hp);
    // Invincibility: de vijand slaat eerst en mist
    await setup(page, 's.dodgeFirst = true; s.enemy.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000, priority: 9 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0 });');
    const before = await hp();
    await waitForMenu(page, 'command');
    expect(await hp()).toBe(before);
    // halve schade: de volgende klap is half zo hard, daarna is het schild weg
    await setup(page, 's.buffs.shieldHit = true; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0 });');
    await waitForMenu(page, 'command');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').buffs.shieldHit)).toBe(false);
    // Shield-relic: 2 Boost is te weinig, 3 Boost zet het schild op; de volgende klap doet 30% minder en breekt het
    const up = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').rv.shield);
    const go = async (cost: number, hits: boolean) => {
      const was = 9999;
      await setup(page, `s.relics = ['shield']; s.dodgeRoll = () => 1; s.player.hp = ${was}; s.player.boost = 6; s.enemy.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: ${hits ? 1000 : 0}, priority: -9, fixedFrac: ${hits ? 0.5 : 'undefined'} }); s.runTurn({ ...window.MOVES.spinAttack, power: 1, accuracy: 0, cost: ${cost} });`);
      await waitForMenu(page, 'command');
      return was - await hp();
    };
    const full = await go(2, true);
    expect(await up()).toBe(false);
    await go(3, false);                       // de vijand mist: het schild blijft staan
    expect(await up()).toBe(true);
    expect(await go(0, true)).toBe(Math.ceil(full * 0.7));
    expect(await up()).toBe(false);
  });

  test('items are free but only 1 per fight; heals ask who', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.party[0].hp = 5; s.party[1].hp = 5; s.bag.healthRing = 2; s.enemy.hp = 9999;');
    const st = () => page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { hp: b.party.map((f: { hp: number }) => f.hp), bag: b.bag.healthRing, used: b.itemsUsed }; });
    await press(page, 'ArrowDown', 'z');        // Items
    await waitForMenu(page, 'bag');
    await press(page, 'z');                     // Health Ring
    await waitForMenu(page, 'choice');          // heal who? (two hurt teammates)
    await press(page, 'ArrowDown', 'z');        // Tails
    await waitForMenu(page, 'command');         // no enemy turn in between
    let s = await st();
    expect(s.hp[0]).toBe(5);
    expect(s.hp[1]).toBeGreaterThan(5);
    expect([s.bag, s.used]).toEqual([1, 1]);
    await press(page, 'ArrowDown', 'z');        // a second item: not allowed
    await waitForMenu(page, 'bag');
    await press(page, 'z');
    await waitForMenu(page, 'bag');
    s = await st();
    expect([s.bag, s.used]).toEqual([1, 1]);
  });

  test('Eggman Alarm: the next enemy is a zone boss and shows the BOSS label', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, 's.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');
    await waitForMenu(page, 'reward');
    await setup(page, "s.rewardChoices[s.cursor] = window.REWARDS.find(r => r.id === 'alarm');");
    await press(page, 'z');
    await waitForMenu(page, 'choice');          // switch question of wave 2
    const b = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { elite: s.elite, rank: s.enemyRank(), boss: ['chaos0', 'gamma', 'gemerl'].includes(s.enemy.def.id), shields: s.enemy.segments }; });
    expect(b).toEqual({ elite: false, rank: 'BOSS', boss: true, shields: 4 });
  });

  test('a lost run deletes the save and shows the run summary; PLAY AGAIN goes to team select', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, "s.player.runDmg = 321; s.defeatedBy = 'Enemy Buzz Bomber'; s.party.forEach(f => { f.hp = 0; }); s.loseRun();");
    await expect.poll(() => page.evaluate(() => localStorage.getItem('sonicrogue_run'))).toBeNull();
    await expect.poll(() => activeScenes(page), { timeout: 15_000 }).toContain('Summary');
    const sum = await page.evaluate(() => (window as any).game.scene.getScene('Summary').data_);
    expect(sum).toMatchObject({ victory: false, wave: 1, defeatedBy: 'Enemy Buzz Bomber' });
    expect(sum.party.map((f: { id: string }) => f.id)).toEqual(['sonic', 'tails', 'amy']);
    expect(sum.party[0].dmg).toBe(321);
    await page.waitForTimeout(700);
    // PLAY AGAIN (Z): meteen weer team kiezen
    await press(page, 'z');
    await expect.poll(() => activeScenes(page)).toContain('CharSelect');
    expect(errors).toEqual([]);
  });

  test('wave 90: Super Egg Robo Z learns from your team in 3 phases, then the Hyper Eggrobo; beating Eggman plays the ending and the summary', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, 's.party.forEach(f => { f.level = 60; f.hp = f.maxHp; }); s.wave = 89; s.enemy.hp = 1; window.settings.talk = 0;');
    await press(page, 'z', 'ArrowRight', 'z');  // Homing Attack
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');
    await throughFactory(page);                 // the last monitor: the final zone
    // Eggman praat eerst (gesprekjes staan aan voor deze test), daarna de wissel-vraag
    const talking = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').talkBox);
    await expect.poll(talking, { timeout: 20_000 }).toBe(true);
    for (let i = 0; i < 20 && await talking(); i++) await press(page, 'z');
    expect(await talking()).toBe(false);
    await waitForMenu(page, 'choice');
    await press(page, 'ArrowDown', 'z');
    await waitForMenu(page, 'command');
    const boss = () => page.evaluate(() => {
      const e = (window as any).game.scene.getScene('Battle').enemy;
      return { id: e.def.id, segments: e.segments, type: e.type, phase: e.phase, atk: e.stages.atk, spd: e.stages.spd, anim: e.anim('idle') };
    });
    expect(await boss()).toMatchObject({ id: 'eggrobo', segments: 6, type: 'power', phase: 1 });
    // 2 schilden kapot -> fase 2 (ATK +1, en het type dat wint van wie de meeste schade deed: Tails, dus SPEED);
    // nog 2 -> fase 3 (nu leerde hij van Sonic: POWER, en zijn hoofd is kapot)
    // (net boven een schild-grens, zodat één gewone klap precies dat schild breekt)
    // elk gebroken schild geeft ook +1 op een random stat: hier altijd SPD, zodat ATK alleen van de fases komt
    await setup(page, 's.rageRoll = () => 0.9;');
    await setup(page, "s.enemy.rule.seen = [{ id: 'tails', name: 'Tails', into: 'speed', dmg: 9999 }];");
    await setup(page, 's.enemy.hp = Math.ceil(s.enemy.maxHp * 4 / 6) + 1; s.player.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.roboBarrage, accuracy: 0 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 5 });');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    expect(await boss()).toMatchObject({ phase: 2, type: 'speed', atk: 1, spd: 1 });
    await setup(page, 's.enemy.hp = Math.ceil(s.enemy.maxHp * 2 / 6) + 1; s.player.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.roboBarrage, accuracy: 1000 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 5 });');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    expect(await boss()).toMatchObject({ phase: 3, type: 'power', atk: 2, spd: 2, anim: 'eggrobo_broken' });
    // kapot, maar nog niet gewonnen: de Hyper Eggrobo stijgt op met zijn twee vuisten, en daarna hangt Eggman zelf open
    const part = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.menu === 'command' ? s.stage?.part : undefined; });
    await setup(page, 's.menu = "busy"; s.enemy.hp = 0; s.winWave();');
    await expect.poll(part, { timeout: 40_000 }).toBe('fists');
    await setup(page, 's.menu = "busy"; s.foeSlots.forEach(sl => { sl.f.hp = 0; }); s.foesDown().then(() => s.winWave());');
    await expect.poll(part, { timeout: 40_000 }).toBe('egg');
    // gewonnen: ending (X slaat over), summary, titelscherm; de save is weg
    await setup(page, 's.menu = "busy"; s.enemy.hp = 0; s.winWave();');
    await expect.poll(() => activeScenes(page), { timeout: 30_000 }).toContain('Ending');
    await page.waitForTimeout(2500);
    await press(page, 'z');                       // eerste regel van het gesprekje
    await press(page, 'x');
    await expect.poll(() => activeScenes(page), { timeout: 15_000 }).toContain('Summary');
    const sum = await page.evaluate(() => (window as any).game.scene.getScene('Summary').data_);
    expect(sum).toMatchObject({ victory: true, wave: 90, mode: 'Classic' });
    expect(sum.defeatedBy).toBeUndefined();
    expect(await page.evaluate(() => localStorage.getItem('sonicrogue_run'))).toBeNull();
    await page.waitForTimeout(700);
    // TITLE SCREEN (X)
    await press(page, 'x');
    await expect.poll(() => activeScenes(page)).toContain('Title');
    expect(errors).toEqual([]);
  });

  test('first GAME START offers the tutorial: PLAY goes to team select, and the question does not come back', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await page.evaluate(() => localStorage.removeItem('sonicrogue_tutorial_offered'));
    const phase = () => page.evaluate(() => (window as any).game.scene.getScene('Title').phase);
    await press(page, 'z');                       // "press any button"
    await page.waitForTimeout(400);
    await press(page, 'z', 'z');                  // intro weg, press start -> menu
    await expect.poll(phase).toBe('menu');
    await press(page, 'z');                       // GAME START
    await expect.poll(phase).toBe('offer');
    await press(page, 'ArrowRight', 'z');         // PLAY
    await expect.poll(() => activeScenes(page)).toContain('CharSelect');
    expect(await page.evaluate(() => localStorage.getItem('sonicrogue_tutorial_offered'))).toBe('1');
    expect(errors).toEqual([]);
  });

  test('help and settings open and close again', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await press(page, 'h');
    await expect.poll(() => activeScenes(page)).toContain('Help');
    await press(page, 'ArrowRight', 'ArrowRight', 'x');
    await expect.poll(() => activeScenes(page)).not.toContain('Help');
    await press(page, 'm');                     // pause menu > Settings
    await expect.poll(() => activeScenes(page)).toContain('Pause');
    await press(page, 'ArrowDown', 'z');
    await expect.poll(() => activeScenes(page)).toContain('Settings');
    expect(await page.evaluate(() => window.game.scene.isVisible('Pause'))).toBe(false); // regression: pause menu drew over Settings
    await press(page, 'x');
    await expect.poll(() => page.evaluate(() => window.game.scene.isVisible('Pause'))).toBe(true);
    await expect.poll(() => activeScenes(page)).not.toContain('Settings');
    await press(page, 'x');
    await expect.poll(() => activeScenes(page)).not.toContain('Pause');
    await waitForMenu(page, 'command');
  });

  test('How to Play on the title screen: topics, pages, and back to the menu', async ({ page }) => {
    await openGame(page);
    await press(page, 'z');
    await page.waitForTimeout(400);
    await press(page, 'z', 'z');                // skip intro, press start
    await press(page, 'ArrowDown', 'z');        // How to Play
    await expect.poll(() => activeScenes(page)).toContain('Help');
    const help = () => page.evaluate(() => { const h = (window as any).game.scene.getScene('Help'); return { cat: h.cat, page: h.page, entries: h.entries }; });
    expect((await help()).entries[0]).toBe('TUTORIAL');
    await press(page, 'ArrowDown', 'ArrowDown', 'ArrowRight'); // BATTLE, page 2
    expect(await help()).toMatchObject({ cat: 2, page: 1 });
    await press(page, 'x');
    await expect.poll(() => activeScenes(page)).not.toContain('Help');
    expect(await activeScenes(page)).toContain('Title');
  });

  test('Patch Notes on the title screen: a NEW! sticker until you open them, every new boss, the tabs, and back', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    const stickers = () => page.evaluate(() => (window as any).game.scene.getScene('Title').items.map((i: { sticker?: unknown }) => !!i.sticker).join());
    const notes = () => page.evaluate(() => { const n = (window as any).game.scene.getScene('PatchNotes'); return { tab: n.tab, pick: n.pick, col: n.col, onTabs: n.onTabs }; });
    await press(page, 'z');
    await page.waitForTimeout(400);
    await press(page, 'z', 'z');                // skip intro, press start
    expect(await stickers()).toBe('false,false,true,false,false,false');
    await press(page, 'ArrowDown', 'ArrowDown', 'z');
    await expect.poll(() => activeScenes(page)).toContain('PatchNotes');
    // elke nieuwe boss in zijn eigen zone (het echte level met de machine), en dan weer de eerste
    for (let i = 0; i < 10; i++) {
      expect(await notes()).toEqual({ tab: 0, pick: i, col: 0, onTabs: false });
      await press(page, i % 2 ? 'z' : 'ArrowRight');
    }
    expect((await notes()).pick).toBe(0);
    await press(page, 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown');
    expect(await notes()).toEqual({ tab: 1, pick: 1, col: 1, onTabs: false });
    await press(page, 'ArrowUp', 'ArrowUp', 'ArrowRight');
    expect(await notes()).toMatchObject({ tab: 2, onTabs: true });
    await press(page, 'x');
    await expect.poll(() => activeScenes(page)).not.toContain('PatchNotes');
    expect(await activeScenes(page)).toContain('Title');
    expect(await stickers()).toBe('false,false,false,false,false,false');
    // gelezen blijft gelezen, tot de volgende update
    await page.reload();
    await expect.poll(() => activeScenes(page)).toContain('Title');
    expect(await stickers()).toBe('false,false,false,false,false,false');
    expect(errors).toEqual([]);
  });

  test('tutorial with Tails: guided fight from How to Play, nothing saved', async ({ page }) => {
    await openGame(page);
    await press(page, 'z');
    await page.waitForTimeout(400);
    await press(page, 'z', 'z', 'ArrowDown', 'z');
    await expect.poll(() => activeScenes(page)).toContain('Help');
    await press(page, 'z');                     // TUTORIAL is selected: start
    await expect.poll(() => activeScenes(page)).toContain('Battle');
    // geen toeval in de begeleide fight (een extra Homing-klap kan de vijand te vroeg verslaan, en Attack kan 5% missen)
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); (window as any).MOVES.spinAttack.accuracy = 1000; s.extraRoll = () => 1; s.dodgeRoll = () => 1; });
    const tut = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { step: s.tut?.index, shown: s.tut?.shown, talking: s.tut?.talking, menu: s.menu, active: s.player?.def.id }; });
    // pas als het spel echt op invoer wacht (niet 'busy'), anders valt een toetsdruk weg als de pc het druk heeft
    const atStep = async (step: number) => expect.poll(async () => { const t = await tut(); return t.shown && t.menu !== 'busy' ? t.step : -1; }, { timeout: 30_000 }).toBe(step);
    await atStep(0);
    await press(page, 'z', 'z', 'z');          // intro, HP/Boost, the foe
    await atStep(3);
    await press(page, 'ArrowRight', 'z');      // Party is not allowed yet
    expect((await tut()).menu).toBe('command');
    await press(page, 'ArrowLeft', 'z', 'z');  // Fight > Spin Attack
    await atStep(4);
    await press(page, 'z');
    await atStep(5);
    await press(page, 'z', 'ArrowRight', 'z'); // Fight > Homing Attack
    await atStep(6);
    await press(page, 'z');
    await atStep(7);
    await press(page, 'ArrowDown', 'z', 'z');  // Items > the heart
    await atStep(8);
    await press(page, 'ArrowUp', 'ArrowRight', 'z', 'z'); // Party > Tails
    await atStep(9);
    expect((await tut()).active).toBe('tails');
    await press(page, 'z');
    await atStep(10);
    await press(page, 'ArrowLeft', 'z', 'z');  // finish it
    await atStep(11);
    expect((await tut()).menu).toBe('reward');
    await press(page, 'z', 'z', 'z', 'z');     // rewards, shop, reroll, team
    await atStep(15);
    await press(page, 'z');                    // pick a reward
    await waitForMenu(page, 'choice');         // Start a run / Back to title
    await press(page, 'ArrowDown', 'z');
    await expect.poll(() => activeScenes(page)).toContain('Title');
    expect(await page.evaluate(() => localStorage.getItem('sonic-rogue-run'))).toBeNull();
  });

  test("Tails' tips: shown the first time, then remembered", async ({ page }) => {
    // (Tails' tips blijven even staan voor je ze weg kunt drukken: vier tips duren samen een tijdje)
    test.setTimeout(90_000);
    await openGame(page);
    // openGame zet de tips uit; dit init-script komt daarna en zet ze weer aan
    await page.addInitScript(() => {
      localStorage.setItem('sonic-rogue-settings', JSON.stringify({ textSpeed: 3, battleSpeed: 2, musicVolume: 0, sfxVolume: 0, battleStyle: 0, tips: 0 }));
    });
    await page.reload();
    await expect.poll(() => activeScenes(page)).toContain('Title');
    const seen = () => page.evaluate(() => localStorage.getItem('sonicrogue_tips_seen') ?? '');
    // het eerste gevecht begint met Tails' tips: je kaart, de meter en Sonic's passive (startRun sluit ze met Z)
    await startRun(page);
    expect(await seen()).toContain('card');
    expect(await seen()).toContain('meter');
    await setup(page, 's.enemy.hp = 1;');
    await press(page, 'z', 'ArrowRight', 'z');  // Homing Attack wins
    // je eerste rank (ook een tip), dan het eerste reward-scherm met de shop-tip
    await closeTips(page, 'reward');
    const tipOpen = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').tipBox);
    await expect.poll(tipOpen).toBe(true);     // first reward screen: the shop tip
    await press(page, 'z');
    await expect.poll(tipOpen).toBe(false);
    expect(await seen()).toContain('rank');
    expect(await seen()).toContain('shop');
  });

  test('Shadow: Chaos Boost gives 3-6 Boost, Chaos Control raises ATK/SPD, a KO makes it free and gives 1 Boost', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['shadow', 'tails']);
    const shadow = () => page.evaluate(() => {
      const s = (window as any).game.scene.getScene('Battle');
      const f = s.player;
      return { chaosFree: f.chaosFree, atk: f.stages.atk, spd: f.stages.spd, boost: f.boost, canChaos: f.canUse((window as any).MOVES.chaosControl) };
    });
    // Chaos Boost (gratis): 3-6 Boost erbij, geen schade
    await setup(page, 's.enemy.hp = 9999; s.player.boost = 0;');
    await press(page, 'z', 'ArrowRight', 'z');
    await waitForMenu(page, 'command');
    const boosted = await shadow();
    expect(boosted.boost).toBeGreaterThanOrEqual(3);
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').enemy.hp)).toBe(9999);
    // Chaos Control maakt de KO: ATK en SPD +1, daarna is hij gratis, en Ultimate Lifeform geeft 1 Boost (6 - 4 + 1 = 3)
    await setup(page, 's.enemy.hp = 1; s.player.boost = 6;');
    await press(page, 'z', 'ArrowLeft', 'ArrowDown', 'z');   // de cursor stond nog op Chaos Boost
    await waitForMenu(page, 'reward');
    const after = await shadow();
    expect(after.chaosFree).toBe(true);
    expect([after.atk, after.spd]).toEqual([1, 1]);
    expect(after.boost).toBe(3);
    await setup(page, 's.player.boost = 0;');
    expect((await shadow()).canChaos).toBe(true);
    expect(errors).toEqual([]);
  });

  test('Shadow: Super Barrage spends all his Boost (at least 2) and is not free after a KO', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['shadow', 'tails']);
    const sh = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { boost: s.player.boost, free: s.player.ultFree, can: s.player.canUse((window as any).MOVES.superBarrage) }; });
    await setup(page, 's.player.level = 30; s.player.boost = 1;');
    expect((await sh()).can).toBe(false);
    await setup(page, 's.player.boost = 5; s.enemy.hp = 1; s.runTurn(window.MOVES.superBarrage);');
    await waitForMenu(page, 'reward');
    const r = await sh();
    expect(r.boost).toBe(1);                     // alles op, en Ultimate Lifeform geeft 1 voor de KO
    expect(r.free).toBe(false);
    expect(r.can).toBe(false);
    expect(errors).toEqual([]);
  });

  test('wave 20 is Dr. Eggman (Shadow only rarely): the Egg Hammer Tank II, a 2 vs 2 with 5 shields, one hit breaks one shield', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    // Eggman in plaats van de zeldzame Shadow (wave 20 heeft nooit een rival)
    await setup(page, 's.wave = 19; s.enemy.hp = 1; s.mainBossRoll = () => 0.5;');
    await press(page, 'z', 'ArrowRight', 'z');  // Homing Attack
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');
    await waitForMenu(page, 'choice');
    await press(page, 'ArrowDown', 'z');          // niet wisselen
    await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Battle').heroSlots.length), { timeout: 30_000 }).toBe(1);
    await waitForMenu(page, 'choice');            // wie vecht er mee?
    await press(page, 'z');
    await waitForMenu(page, 'command');
    const foes = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.foeSlots.map((x: any) => ({ id: x.f.def.id, type: x.f.type, segments: x.f.segments, gone: !!x.gone, hp: x.f.hp, max: x.f.maxHp })); });
    expect(await foes()).toMatchObject([{ id: 'eggHammer', type: 'power', segments: 2, gone: false }, { id: 'eggman', type: 'speed', segments: 5, gone: false }]);
    // de hamer eraf, en dan een veel te sterke klap op de tank: die stopt op een schild, en is dus nooit meteen KO
    await setup(page, 's.foeSlots[0].f.hp = 0; s.extraRoll = () => 1; void s.duoFoesDown();');
    await expect.poll(async () => (await foes())[0].gone).toBe(true);
    await page.waitForTimeout(600);
    await setup(page, "s.player.level = 45; const m = { ...window.MOVES.spinAttack, accuracy: 1000, power: 60 }; s.duoPicks = [{ slot: 0, move: m, target: 1 }, { slot: 1, move: { ...m, power: 0 }, target: 1 }]; s.duoPicking = 2; void s.runDuoTurn();");
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    const tank = (await foes())[1], size = tank.max / 5;
    expect(tank.hp).toBeGreaterThan(0);
    expect(tank.hp).toBeLessThan(tank.max);
    expect(Math.abs(tank.hp / size - Math.round(tank.hp / size))).toBeLessThan(0.05);   // precies op een grens
    expect(errors).toEqual([]);
  });

  test('wave 20, Knock Off the Hammer: ATK +1 every turn, the hammer comes off, the tank is open for 2 turns, then it is back', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `const ham = s.foeSlots.find(x => x.f.def.part), tank = s.foeSlots.find(x => x.f.rule); return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.party.forEach(f => { f.level = 40; f.hp = f.maxHp; }); s.wave = 20; s.menu = 'busy'; s.startWave();");
    await waitForMenu(page, 'command');
    expect(await get('[s.duo, s.waveDuo, s.parNow(), ham.f.stages.atk, tank.f.rule.phase, ham.f.def.id, tank.f.def.id]')).toEqual([true, false, 11, 3, 'up', 'eggHammer', 'eggman']);
    // een ronde: elke held doet deze klap op dat doelwit (0 = de hamer, 1 = de tank)
    const round = (power: number, target: number) => turn(page, `const m = { ...window.MOVES.spinAttack, accuracy: 1000, power: ${power} }; s.duoPicks = [0, 1].map(slot => ({ slot, move: m, target: ${target} })); s.duoPicking = 2; void s.runDuoTurn();`);
    await setup(page, 'for (const x of s.foeSlots) x.f.segments = 0;');
    await setup(page, 'window.MOVES.hammerSwing.accuracy = 1000;');
    await round(1, 1);
    expect(await get('[ham.f.stages.atk, tank.f.rule.phase, !!ham.gone]')).toEqual([4, 'up', false]);
    // elke klap van de hamer raakt je allebei, en zij staan daarna weer op hun plek
    expect(await get('s.heroSlots.map(x => [x.f.hp < x.f.maxHp, x.spr.x === x.home.x, x.spr.y === x.home.y])')).toEqual([[true, true, true], [true, true, true]]);
    await setup(page, 's.party.forEach(f => { f.hp = f.maxHp; });');
    // de hamer eraf: Eggman is die beurt kwijt aan schrikken, en dan staat de tank 2 beurten open
    await setup(page, 's.foeSlots[0].f.hp = 1;');
    await round(1, 0);
    expect(await get('[tank.f.rule.phase, tank.f.rule.turn, !!ham.gone, !!s.hammerTag, tank.spr.anims.currentAnim.key]')).toEqual(['down', 2, true, true, 'eb_hammer2_open']);
    await round(1, 1);
    expect(await get('[tank.f.rule.phase, tank.f.rule.turn, !!ham.gone]')).toEqual(['down', 1, true]);
    await round(1, 1);
    expect(await get('[tank.f.rule.phase, !!ham.gone, ham.f.hp === ham.f.maxHp, ham.f.stages.atk, ham.f.segments, !!s.hammerTag]')).toEqual(['up', false, true, 3, 2, false]);
    // de tank zelf KO = gewonnen, ook al hangt de hamer er nog; daarna de Eggman-relic
    await setup(page, "s.foeSlots[1].f.hp = 1; s.foeSlots[1].f.segments = 0; const m = { ...window.MOVES.spinAttack, accuracy: 1000 }; s.duoPicks = [0, 1].map(slot => ({ slot, move: m, target: 1 })); s.duoPicking = 2; void s.runDuoTurn();");
    await waitForMenu(page, 'relic');
    expect(await get('[s.duo, s.hammerChain === undefined, s.zoneRanks.length > 0]')).toEqual([false, true, true]);
    expect(errors).toEqual([]);
  });

  test('relics in a 2 vs 2: Dash Panel and Ancient Light for both heroes, Speed Shoes goes first, Mystic Melody is a free switch', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'amy']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.relics = ['dashPanel', 'ancientLight', 'speedShoes', 'mysticMelody']; s.party.forEach(f => { f.level = 60; f.hp = f.maxHp; f.boost = 2; }); s.wave = 20; s.menu = 'busy'; s.startWave();");
    // eerst van leider wisselen, dan een partner: pas daarna geven de relics iets, en aan allebei
    await waitForMenu(page, 'choice');
    await press(page, 'z');
    await waitForMenu(page, 'choice');
    await press(page, 'z');
    await expect.poll(() => get('[s.heroSlots[0]?.f.def.id !== "sonic", s.menu]'), { timeout: 30_000 }).toEqual([true, 'choice']);
    await press(page, 'z');
    await expect.poll(() => get('!!s.relicPick'), { timeout: 30_000 }).toBe(true);
    await press(page, 'z');                     // Ancient Light: Attack
    await waitForMenu(page, 'command');
    expect(await get('s.heroSlots.map(x => [x.f.boost, x.f.stages.atk])')).toEqual([[3, 3], [3, 3]]);
    // Speed Shoes: ook tegen veel snellere vijanden gaat de eerste aanval die je koos voor
    await setup(page, "s.foeSlots.forEach(x => { x.f.spdMult = 50; }); const m = { ...window.MOVES.spinAttack, accuracy: 1000, power: 1 }; s.duoPicks = [0, 1].map(slot => ({ slot, move: m, target: 1 })); s.duoPicking = 2; void s.runDuoTurn();");
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    const first = () => get("[s.rv.speedShoes, s.log.rows.filter(r => r.kind === 'move' && r.turn === s.log.turn - 1)[0].who === s.heroSlots[0].f]");
    expect(await first()).toEqual([false, true]);
    // Mystic Melody: hij wisselt meteen, de vijanden doen niks, en wie erin komt kiest nog iets
    const before = await get<[number, string]>('[s.log.turn, s.heroSlots[0].f.def.id]');
    await setup(page, 's.party.forEach(f => { f.hp = f.maxHp; }); void s.duoSwitchPick();');
    await waitForMenu(page, 'choice');
    await press(page, 'z');
    await waitForMenu(page, 'command');
    expect(await get('[s.relicState.melody, s.rv.melody, s.duoPicking, s.duoPicks.length, s.log.turn]')).toEqual([1, false, 0, 0, before[0]]);
    expect(await get('s.heroSlots[0].f.def.id')).not.toBe(before[1]);
    expect(errors).toEqual([]);
  });

  test('wave 20 right after a 2 vs 2: you pick again who fights the boss, and Knuckles only jumps in front of a real attack', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles', 'sonic', 'amy']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.party.forEach(f => { f.level = 50; f.hp = f.maxHp; }); s.forceDuo = true; s.forceFoe = 'beetle'; s.wave = 19; s.menu = 'busy'; s.startWave();");
    await noSwitch(page, 'z');
    await setup(page, 's.foeSlots.forEach(x => { x.f.hp = 1; }); const m = { ...window.MOVES.spinAttack, accuracy: 1000, power: 200 }; s.duoPicks = [0, 1].map(slot => ({ slot, move: m, target: slot })); s.duoPicking = 2; void s.runDuoTurn();');
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');
    await waitForMenu(page, 'choice');          // Will you switch characters?
    await noSwitch(page, 'z');                  // nee, en wie vecht er mee?
    expect(await get('[s.wave, s.duo, s.foeSlots.map(x => x.f.def.id).join(), s.heroSlots.length]')).toEqual([20, true, 'eggHammer,eggman', 2]);
    // Guard terwijl de partner de hamer eraf slaat: de tank schrikt alleen, dus niemand springt ergens voor
    await setup(page, "s.__said = []; const say = s.say.bind(s); s.say = (t, ...a) => { s.__said.push(t); return say(t, ...a); }; s.foeSlots[0].f.hp = 1; s.foeSlots[0].f.segments = 0;");
    const round = async () => {
      await setup(page, "const m = { ...window.MOVES.spinAttack, accuracy: 1000, power: 60 }, k = s.heroSlots.findIndex(x => x.f.def.id === 'knuckles'); s.heroSlots[k].f.lastMove = ''; s.heroSlots[k].f.boost = 6; s.duoPicks = [{ slot: k, move: window.MOVES.guard, target: 0 }, { slot: 1 - k, move: m, target: 0 }]; s.duoPicking = 2; void s.runDuoTurn();");
      await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
      await waitForMenu(page, 'command');
      return get<boolean>("s.__said.splice(0).some(t => t.includes('jumps in front of'))");
    };
    expect(await round()).toBe(false);
    expect(await get('s.foeSlots[0].gone')).toBe(true);
    // en als er wel een klap komt: dan springt hij voor zijn partner (de tank kiest hem zo als doelwit)
    await setup(page, "s.pickEnemyMove = () => ({ ...window.MOVES.tankBump, accuracy: 1000, priority: -9 }); const g = Phaser.Utils.Array.GetRandom; s.__g = g; Phaser.Utils.Array.GetRandom = l => (l.includes(s.heroSlots[0]) ? l.find(x => x.f.def.id !== 'knuckles') : g(l));");
    expect(await round()).toBe(true);
    expect(errors).toEqual([]);
  });

  test('wave 40 in Sunset Hill, Momentum: SPD +1 every turn, a debuff halves the roll, and at the last shield it rolls first', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['amy', 'tails']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.party.forEach(f => { f.level = 60; f.hp = f.maxHp; }); s.zoneOrder = ['route99', 'leafforest', 'musicplant', 'sunset', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon']; s.wave = 40; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await get('[s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.enemy.counters, s.parNow(), s.enemy.stages.spd, !!s.rollTag]')).toEqual(['Egg Ball No.2', 'speed', 'momentum', 5, [], 9, 0, false]);
    await setup(page, 'window.MOVES.eggRoll.accuracy = window.MOVES.eggRush.accuracy = 1000; s.enemy.segments = 0;');
    const hit = (o = '') => `s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1${o} });`;
    // elke beurt sneller; hij rolt over haar heen en staat daarna weer op zijn plek
    await turn(page, hit()); await turn(page, hit());
    expect(await get('[s.enemy.stages.spd, s.rollTag.name, s.player.hp < s.player.maxHp]')).toEqual([2, 'ROLL +20%', true]);
    expect(await get('[s.foe.x === s.foeHome.x, s.foe.y === s.foeHome.y, s.foe.anims.currentAnim.key]')).toEqual([true, true, 'eb_ball_idle']);
    // Tails verlaagt een stat (Sabotage): deze rol doet de helft, en daarna rolt hij weer gewoon
    const words = () => get<string[]>('s.log.rows.flatMap(r => r.chips.map(c => c.t))');
    expect(await words()).not.toContain('-50%');
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.switchTo(s.party[1]); });
    await turn(page, hit());
    expect(await words()).toContain('-50%');
    expect(await get('s.enemy.rule.slow')).toBe(false);
    // het laatste schild: hij rolt vóór een gewone move, maar na een priority-move
    const order = () => get<string[]>("s.log.rows.filter(r => r.kind === 'move' && r.turn === s.log.turn - 1).map(r => r.title)");
    await setup(page, 's.enemy.segments = 5; s.enemy.shieldsBroken = 4; s.enemy.hp = Math.round(s.enemy.maxHp * 0.15);');
    await turn(page, hit());
    expect(await order()).toEqual(['Egg Roll', 'Attack']);
    await turn(page, hit(', priority: 1'));
    expect(await order()).toEqual(['Attack', 'Egg Roll']);
    // breekt het laatste schild door Debris Storm, dan komt de balk met wat er verandert ook
    await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), e = s.enemy;
      s.menu = 'busy'; s.__bars = []; s.foeBanner = (title: string, sub: string) => { s.__bars.push(title, sub); return Promise.resolve(); };
      e.shieldsBroken = 3; e.hp = Math.round(e.maxHp * 0.21); e.storm = 2; e.stormBy = s.player; e.stormPower = 60;
      await s.stormTick(e); delete s.foeBanner; s.openCommand();
    });
    expect(await get("[s.enemy.shieldsBroken, s.__bars[0], s.__bars[1].includes('It rolls before you now')]")).toEqual([4, 'ENRAGE!', true]);
    await setup(page, 's.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 3 });');
    await waitForMenu(page, 'relic');
    expect(await get('[s.rollTag === undefined, s.ballSpin === undefined]')).toEqual([true, true]);
    expect(errors).toEqual([]);
  });

  test('wave 40 in Music Plant, Feedback: every Boost you spend lights a disc, the third one makes it strike back, a stun turns them dark', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['amy', 'tails']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    // (zonder noten: een Wrong Note dooft zijn schijven ook)
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.grooveRoll = () => {}; s.party.forEach(f => { f.level = 60; f.hp = f.maxHp; f.boost = 6; }); s.zoneOrder = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon']; s.wave = 40; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await get('[s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.enemy.counters, s.parNow(), s.enemy.rule.lit]')).toEqual(['Egg Totem', 'fly', 'feedback', 5, [], 12, 0]);
    // zijn gewone schijf mist steeds, dan komt alle schade van Feedback
    await setup(page, 'window.MOVES.discThrow.accuracy = 0; window.MOVES.feedback.accuracy = 1000; s.enemy.segments = 0;');
    const basic = 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });';
    const spend = (n: number) => `s.party.forEach(f => { f.boost = 6; }); s.runTurn({ ...window.MOVES.hammerSmash, accuracy: 1000, power: 1, cost: ${n} });`, boost = spend(1);
    const state = () => get('[s.enemy.rule.lit, s.foe.anims.currentAnim.key, !!s.intentFx, s.player.maxHp - s.player.hp]');
    const strike = await get<number>('Math.ceil(s.player.maxHp / 4)');
    // het Fight-menu zegt bij elke move wat hij doet (Attack, Piko Hammer voor 1 Boost, Hammer Twirl voor 2)
    const hint = async () => {
      await setup(page, 's.party.forEach(f => { f.boost = 6; }); s.openFight();');
      const out = await get("['spinAttack', 'hammerSmash', 'hammerTwirl'].map(id => { s.cursor = s.player.moves.indexOf(id); s.refreshCursor(); return s.ruleHint(window.MOVES[id])?.[0] ?? ''; })");
      await setup(page, 's.openCommand();');
      return out;
    };
    // een gewone Attack zet niks aan; elk punt Boost een schijf, en bij twee staat het "!" naast hem
    await turn(page, basic);
    expect(await state()).toEqual([0, 'eb_totem_idle0', false, 0]);
    expect(await hint()).toEqual(['', 'DISCS +1', 'DISCS +2']);
    await turn(page, boost);
    expect(await state()).toEqual([1, 'eb_totem_idle1', false, 0]);
    expect(await hint()).toEqual(['', 'DISCS +1', 'STRIKES BACK']);
    await turn(page, boost);
    expect(await state()).toEqual([2, 'eb_totem_idle2', true, 0]);
    expect(await hint()).toEqual(['', 'STRIKES BACK', 'STRIKES BACK']);
    // de derde: meteen de klap, en de schijven zijn weer uit
    await turn(page, boost);
    expect(await state()).toEqual([0, 'eb_totem_idle0', false, strike]);
    expect(await get("s.log.rows.filter(r => r.kind === 'move').slice(-3).map(r => r.title)")).toEqual(['Piko Hammer', 'Feedback', 'Disc Throw']);
    // een move van 2 Boost zet er twee tegelijk aan, en een dure move laat hem meteen terugslaan
    await setup(page, 's.player.hp = s.player.maxHp;');
    await turn(page, spend(2));
    expect(await state()).toEqual([2, 'eb_totem_idle2', true, 0]);
    await setup(page, 's.enemy.rule.lit = 0;');
    await turn(page, spend(6));
    expect(await state()).toEqual([0, 'eb_totem_idle0', false, strike]);
    // verdoofd: wat er brandde gaat uit, en er komt geen klap
    await setup(page, 's.player.hp = s.player.maxHp; s.enemy.rule.lit = 2; s.enemy.stun = 1;');
    await turn(page, boost);
    expect(await state()).toEqual([0, 'eb_totem_idle0', false, 0]);
    // het laatste schild: twee schijven zijn genoeg
    await setup(page, 's.enemy.segments = 5; s.enemy.shieldsBroken = 4; s.enemy.hp = Math.round(s.enemy.maxHp * 0.15);');
    await turn(page, boost);
    expect(await state()).toEqual([1, 'eb_totem_idle1', true, 0]);
    await turn(page, boost);
    expect(await state()).toEqual([0, 'eb_totem_idle0', false, strike]);
    // de klap kan je KO slaan: dan komt de volgende held
    await setup(page, 's.pickTeammate = () => Promise.resolve(1); s.player.hp = 3; s.enemy.rule.lit = 1;');
    await turn(page, boost);
    expect(await get('[s.party[0].fainted, s.player.def.id, s.enemy.rule.lit]')).toEqual([true, 'tails', 0]);
    // gaat hij neer op de move die de laatste schijf zou aanzetten, dan komt er geen klap meer
    await setup(page, "s.enemy.rule.lit = 1; s.enemy.hp = 1; s.player.boost = 6; s.runTurn({ ...window.MOVES[s.player.moves[1]], accuracy: 1000, priority: 3 });");
    await waitForMenu(page, 'relic');
    expect(await get('[s.player.hp === s.player.maxHp, s.discGlow === undefined]')).toEqual([true, true]);
    expect(errors).toEqual([]);
  });

  test('wave 40 in Toy Kingdom, Roll the Dice: a new side every turn, the spikes cost 25%, a stun keeps the side, and a bomb at the last shield', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.effectRoll = () => 0.99; s.party.forEach(f => { f.level = 60; f.hp = f.maxHp; f.boost = 6; }); s.zoneOrder = ['route99', 'leafforest', 'sunset', 'toy', 'musicplant', 'iceparadise', 'twinkle', 'hotcrater', 'skycanyon']; s.wave = 40; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await get('[s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.parNow()]')).toEqual(['Egg Cube', 'power', 'rollDice', 5, 14]);
    // zijn speelgoed mist steeds, dan komt alle schade van de kanten
    await setup(page, "for (const id of ['cubePlane', 'cubeSpikes', 'cubeRocket', 'cubeBomb']) window.MOVES[id].accuracy = 0; s.enemy.segments = 0; s.enemy.hp = 99999;");
    const soft = 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });';
    const side = () => get<string>('s.enemy.rule.phase'), hurt = () => get<number>('s.player.maxHp - s.player.hp');
    // elke drie beurten ligt elke kant een keer boven, en alleen de stekels doen pijn
    const quarter = await get<number>('Math.ceil(s.player.maxHp / 4)'), seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      const now = await side();
      seen.push(now);
      await setup(page, 's.player.hp = s.player.maxHp;');
      await turn(page, soft);
      expect(await hurt(), now).toBe(now === 'spikes' ? quarter : 0);
    }
    expect([...seen].sort()).toEqual(['open', 'shield', 'spikes']);
    // een stun houdt hem op zijn kant, en het Fight-menu weet welke dat is
    const kept = await side();
    await setup(page, 's.enemy.stun = 1;');
    await turn(page, soft);
    expect(await side()).toBe(kept);
    // het laatste schild: de bom-kant komt meteen boven, hij gooit hem, en twee beurten later gaat die af voor 35%
    await setup(page, "Object.defineProperty(s.enemy, 'maxHp', { get: () => 1000 }); s.enemy.segments = 5; s.enemy.shieldsBroken = 3; s.enemy.hp = 201; s.enemy.rule.phase = 'open';");
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 60 });');
    expect([await get('[s.enemy.shieldsBroken, s.enemy.enraged]'), await side()]).toEqual([[4, true], 'bomb']);
    await setup(page, 's.enemy.hp = 190; window.MOVES.cubeBomb.accuracy = 1000; window.MOVES.cubeBomb.power = 1;');
    await turn(page, soft);
    expect(await get('[s.enemy.rule.bomb, !!s.toyBomb]')).toEqual([1, true]);
    await setup(page, "s.enemy.rule.phase = 'shield';");
    await turn(page, soft);
    expect(await get('[s.enemy.rule.bomb, !!s.toyBomb]')).toEqual([0, true]);
    await setup(page, "s.enemy.rule.phase = 'shield'; s.player.hp = s.player.maxHp;");
    await turn(page, soft);
    expect(await hurt()).toBe(await get('Math.round(s.player.maxHp * 0.35)'));
    expect(await get('[s.enemy.rule.bomb ?? null, !!s.toyBomb]')).toEqual([null, false]);
    await setup(page, "s.enemy.hp = 1; s.enemy.rule.phase = 'open'; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });");
    await waitForMenu(page, 'relic');
    expect(errors).toEqual([]);
  });

  test('wave 60 in Twinkle Snow, Frost Wheels: +3 at the start, every hit 1 off, the ice block, a broken shield warms you up next turn, and the Blizzard', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles', 'amy']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.effectRoll = () => 0.99; s.party.forEach(f => { f.level = 80; f.hp = f.maxHp; f.boost = 6; }); s.zoneOrder = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon']; s.wave = 60; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    // iedereen begint met 3 meer, tot 7
    expect(await get('[s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.parNow(), s.frostMax(), s.party.map(f => f.cold)]')).toEqual(['Egg Chaser', 'speed', 'frostWheels', 5, 12, 7, [7, 7]]);
    await setup(page, 'window.MOVES.chaserRush.accuracy = window.MOVES.chaserBall.accuracy = 1000; s.enemy.segments = 0; s.enemy.hp = 99999;');
    const hit = 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });', raak = 's.effectRoll = () => 0;', mis = 's.effectRoll = () => 0.99;';
    const words = () => get<string[]>("s.log.rows.filter(r => r.turn === s.log.turn - 1).flatMap(r => [r.title, ...r.chips.map(c => c.t)])");
    // een klap haalt er 1 af, en de beurt zelf ook
    await turn(page, hit);
    expect(await get('[s.player.cold, s.player.iced, s.coldTag.name]')).toEqual([5, 0, 'HIT: FROSTBITE -1']);
    // Guard: geen kou en geen ijs, ook al zou het raak zijn
    await turn(page, `${raak} s.player.cold = 7; s.runTurn(window.MOVES.guard);`);
    expect(await get('[s.player.cold, s.player.iced, s.enemy.rule.rest ?? 0]')).toEqual([6, 0, 0]);
    // vast in het ijs: daarna kan hij het vier beurten niet, en de knop Fight is Wait
    await turn(page, `${raak} s.player.cold = 7; ${hit}`);
    expect(await get('[s.player.cold, s.player.iced, s.iceBlocks.size, s.enemy.rule.rest, s.askText()]')).toEqual([5, 2, 1, 4, 'Trapped in ice! Switch or wait?']);
    // in het ijs slaat Knuckles niet terug
    const hp = await get<number>('s.enemy.hp');
    await setup(page, `${mis} s.cursor = 0; s.refreshCursor(); s.confirm();`);
    await waitForMenu(page, 'command');
    expect(await get('[s.player.cold, s.player.iced, s.enemy.hp]')).toEqual([3, 1, hp]);
    expect(await words()).toContain('TRAPPED');
    // wisselen kan ook, en op de bank smelt het vanzelf (Knuckles komt eruit, en wordt weer warm)
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.switchTo(s.party[1]); });
    await turn(page, hit);
    expect(await get("[s.player.def.id, s.party[0].iced, s.party[0].cold, s.iceBlocks.size]")).toEqual(['amy', 0, 5, 0]);
    // een schild kapot: de warmte komt pas aan het begin van de volgende beurt (7, min de klap, min de beurt, plus 1)
    await setup(page, "s.player.cold = 7; Object.defineProperty(s.enemy, 'maxHp', { get: () => 1000 }); s.enemy.segments = 5; s.enemy.shieldsBroken = 1; s.enemy.hp = 605;");
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 60 });');
    expect(await get('[s.enemy.shieldsBroken, s.player.cold]')).toEqual([2, 6]);
    // op 1 is dat te laat: ze bevriest, en de warmte is voor wie er dan in komt
    await setup(page, 's.pickTeammate = () => Promise.resolve(0); s.party[0].cold = 5; s.player.cold = 1; s.enemy.hp = 405;');
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 60 });');
    expect(await get('[s.enemy.shieldsBroken, s.party[1].fainted, s.player.def.id]')).toEqual([3, true, 'knuckles']);
    // het laatste schild: weer half heel, en elke beurt ACC -1 voor het hele team (een ultimate mist nooit)
    await setup(page, 's.party[1].fainted = false; s.party[1].hp = s.party[1].maxHp; s.player.cold = 7; s.enemy.hp = 205;');
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 60 });');
    expect(await get('[s.enemy.shieldsBroken, s.enemy.hp <= 500 && s.enemy.hp > 300, s.enemy.rule.blizzard, s.party.map(f => f.field.acc), s.fieldText.text, !!s.blizzard]')).toEqual([4, true, 1, [-1, -1], 'BLIZZARD -1', true]);
    await turn(page, `s.player.cold = 7; ${hit}`);
    expect(await get('[s.enemy.rule.blizzard, s.party.map(f => f.field.acc), s.fieldText.text]')).toEqual([2, [-2, -2], 'BLIZZARD -2']);
    // verslagen: het ijs en de storm zijn weg, en het maximum is weer gewoon
    await setup(page, 's.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 3 });');
    await waitForMenu(page, 'relic');
    expect(await get('[s.party.map(f => [f.iced, f.field.acc]), !!s.blizzard, !!s.coldTag, s.frostMax()]')).toEqual([[[0, 0], [0, 0]], false, false, 5]);
    expect(errors).toEqual([]);
  });

  test('wave 60 in Ice Paradise, Bombing Run: climbs out of reach, bombs the bench too, one Fly hit knocks it down, and the last shield', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.effectRoll = () => 0.99; s.party.forEach(f => { f.level = 80; f.hp = f.maxHp; f.boost = 6; }); s.zoneOrder = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'iceparadise', 'twinkle', 'hotcrater', 'skycanyon']; s.wave = 60; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    const stand = () => get('[s.enemy.rule.phase, s.aeroAt, s.aeroTag?.name ?? null]');
    expect(await get('[s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.parNow()]')).toEqual(['Aero Egg', 'fly', 'bombingRun', 5, 16]);
    expect(await stand()).toEqual(['low', 'low', 'CLIMBS NEXT TURN']);
    await setup(page, 'window.MOVES.aeroTail.accuracy = window.MOVES.aeroBombs.accuracy = window.MOVES.aeroRise.accuracy = 1000; s.enemy.segments = 0; s.enemy.hp = 99999;');
    const hit = 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });';
    const words = () => get<string[]>("s.log.rows.filter(r => r.turn === s.log.turn - 1).flatMap(r => [r.title, ...r.chips.map(c => c.t)])");
    const hps = () => get<number[]>('s.party.map(f => f.hp)');
    // beurt 1 de staart, beurt 2 stijgt hij op en doet hij geen schade
    await turn(page, hit);
    expect(await stand()).toEqual(['climb', 'low', 'CLIMBS THIS TURN']);
    const full = await hps();
    await turn(page, hit);
    expect(await stand()).toEqual(['high', 'high', 'BOMBS THIS TURN!']);
    expect(await hps()).toEqual(full);
    // Sonic kan er niet bij: het menu zegt het, en een move die Boost kost is niet te kiezen
    await setup(page, 's.player.boost = 6; s.openFight(); s.cursor = s.player.moves.indexOf("homingAttack"); s.refreshCursor(); s.confirm();');
    expect(await get('[s.menu, s.ruleHint(window.MOVES.homingAttack)[0], s.ruleHint(window.MOVES.spinAttack)[0]]')).toEqual(['fight', 'OUT OF REACH', 'OUT OF REACH']);
    await press(page, 'x');
    // de gewone aanval mist, en dan vallen de bommen op iedereen, de bank ook
    await turn(page, hit);
    const after = await hps();
    for (const i of [0, 1, 2]) expect(after[i]).toBeLessThan(full[i]);
    expect(await words()).toContain('MISSED');
    expect(await stand()).toEqual(['low', 'low', 'CLIMBS NEXT TURN']);
    // de volgende keer staat Tails klaar: een klap en hij ligt beneden, zonder bommen, en hij begint weer te tellen
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.switchTo(s.party[1]); });
    await turn(page, hit);
    await turn(page, hit);
    expect(await stand()).toEqual(['high', 'high', 'BOMBS THIS TURN!']);
    // (Mirror Ice: de aanval van net kan nu niet nog eens, dus daar staat niks bij)
    expect(await get('[s.ruleHint(window.MOVES.copterDive)[0], s.ruleHint(window.MOVES.spinAttack) ?? null]')).toEqual(['KNOCKS DOWN', null]);
    const before = await hps();
    await turn(page, hit);
    expect(await hps()).toEqual(before);
    expect(await stand()).toEqual(['low', 'low', 'CLIMBS IN 2 TURNS']);
    // het laatste schild: slaan en opstijgen in dezelfde beurt, en de beurt erna de bommen
    await setup(page, "Object.defineProperty(s.enemy, 'maxHp', { get: () => 1000 }); s.enemy.segments = 5; s.enemy.shieldsBroken = 3; s.enemy.hp = 205; s.party.forEach(f => { f.hp = f.maxHp; });");
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 60 });');
    expect(await get('[s.enemy.shieldsBroken, s.enemy.enraged]')).toEqual([4, true]);
    await setup(page, "s.enemy.hp = 190; s.enemy.rule.phase = 'climb'; s.party.forEach(f => { f.hp = f.maxHp; });");
    const heel = await hps();
    await turn(page, hit);
    expect(await stand()).toEqual(['high', 'high', 'BOMBS THIS TURN!']);
    expect((await hps())[1]).toBeLessThan(heel[1]);
    // daarboven verslagen: hij stort neer, er vallen geen bommen meer, en het Fight-menu is weer vrij
    await setup(page, 's.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });');
    await waitForMenu(page, 'relic');
    expect(await get('[s.party.map(f => f.skyFoe), !!s.aeroTag, !!s.bombing, s.party.every(f => f.hp === f.maxHp)]')).toEqual([[false, false, false], false, false, true]);
    expect(errors).toEqual([]);
  });

  /** Wave 80 in Hot Crater: de Egg Bomber Tank, met schilden van 200 HP. Zijn bommen raken altijd, en de hitte doet even niks. */
  async function meetTank(page: Page) {
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.effectRoll = () => 0.99; s.party.forEach(f => { f.level = 80; f.hp = f.maxHp; f.boost = 6; }); s.zoneOrder = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'iceparadise', 'twinkle', 'hotcrater', 'skycanyon']; s.wave = 80; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.parNow()]; })).toEqual(['Egg Bomber Tank', 'power', 'returnFire', 5, 12]);
    await setup(page, "for (const id of ['tankSmall', 'tankBig', 'tankHuge']) window.MOVES[id].accuracy = 1000; s.heatTick = async () => {}; Object.defineProperty(s.enemy, 'maxHp', { get: () => 1000 }); s.enemy.hp = 1000;");
  }

  test('wave 80 in Hot Crater, Return Fire: a harder hit loads a bigger bomb, and a huge one hits the bench too', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await meetTank(page);
    const bomb = () => get('[s.enemy.rule.phase, s.tankGun.shell ?? null, s.tankTag?.name ?? null, !!s.intentFx]');
    await expect.poll(bomb).toEqual(['small', 'small', 'SMALL BOMB', false]);
    const soft = 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });';
    const rest = () => setup(page, 's.party.forEach(f => { f.hp = f.maxHp; f.stages.def = 0; }); s.enemy.stages.atk = 0; s.refreshPartyHeads();');
    const hurt = () => get<number[]>('s.party.map(f => f.maxHp - f.hp)');
    // zacht geraakt: weer een kleine bom, en alleen je fighter voelt hem
    await turn(page, soft);
    const small = await hurt();
    expect(small[0]).toBeGreaterThan(0);
    expect(small.slice(1)).toEqual([0, 0]);
    await expect.poll(bomb).toEqual(['small', 'small', 'SMALL BOMB', false]);
    // een half schild in deze beurt (alles telt samen): de volgende is groot, met het "!"
    await setup(page, 's.enemy.rule.load = 60; s.enemy.rule.load += 60;');
    await turn(page, soft);
    await expect.poll(bomb).toEqual(['big', 'big', 'BIG BOMB!', true]);
    // het Fight-menu zegt wat je ermee laadt, en een klap die precies een schild breekt is nooit reusachtig
    expect(await get('s.ruleHint({ ...window.MOVES.spinAttack, power: 1 })[0]')).toBe('LOADS SMALL');
    await rest();
    // (80 power doet hier 62 tot 73: altijd meer dan de 50 tot de schildlijn, met 60 power was dat soms net te weinig)
    await setup(page, 's.enemy.hp = 850; s.enemy.rule.load = 0;');
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 80 });');
    const big = await hurt();
    expect(big[0]).toBeGreaterThan(small[0] * 1.8);
    expect(big.slice(1)).toEqual([0, 0]);
    expect(await get('[s.enemy.hp, s.enemy.shieldsBroken]')).toEqual([800, 1]);
    // meer dan een heel schild: reusachtig, en die valt op iedereen
    await rest();
    await setup(page, 's.enemy.rule.load = 201;');
    await turn(page, soft);
    await expect.poll(bomb).toEqual(['huge', 'huge', 'HUGE BOMB!', true]);
    await rest();
    await turn(page, soft);
    for (const n of await hurt()) expect(n).toBeGreaterThan(0);
    expect(await get('[!!s.bombing, s.heroSlots.length]')).toEqual([false, 0]);
    expect(errors).toEqual([]);
  });

  test('wave 80 in Hot Crater, Return Fire: a stun makes the bomb backfire, the last shield loads bigger ones, and it is for whoever is in the field', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await meetTank(page);
    const bomb = () => get('[s.enemy.rule.phase, s.tankGun.shell ?? null, s.tankTag?.name ?? null, !!s.intentFx]');
    const soft = 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });';
    const rest = () => setup(page, 's.party.forEach(f => { f.hp = f.maxHp; f.stages.def = 0; }); s.enemy.stages.atk = 0; s.refreshPartyHeads();');
    const hurt = () => get<number[]>('s.party.map(f => f.maxHp - f.hp)');
    // verdoofd met een grote bom erin: die gaat in zijn eigen kanon af en kost hem een half schild, en jou niks
    await setup(page, 's.enemy.rule.load = 150;');
    await turn(page, soft);
    await rest();
    await setup(page, 's.enemy.hp = 780; s.enemy.stun = 1;');
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 0 });');
    expect(await hurt()).toEqual([0, 0, 0]);
    expect(await get('s.enemy.hp')).toBe(680);
    expect(await get("s.log.rows.filter(r => r.turn === s.log.turn - 1).flatMap(r => r.chips.map(c => c.t))")).toContain('BACKFIRE!');
    await expect.poll(() => get('[s.tankGun.burst, s.enemy.rule.blown, s.enemy.rule.phase]')).toEqual([false, false, 'small']);
    // het laatste schild: elke bom een maat groter, ook na een zachte klap
    await setup(page, 's.enemy.shieldsBroken = 3; s.enemy.hp = 205;');
    await turn(page, 's.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 60 });');
    expect(await get('[s.enemy.shieldsBroken, s.enemy.enraged]')).toEqual([4, true]);
    await rest();
    await setup(page, 's.enemy.rule.load = 0;');
    await turn(page, soft);
    await expect.poll(bomb).toEqual(['big', 'big', 'BIG BOMB!', true]);
    // wisselen: de bom is voor wie er dan staat
    await rest();
    await turn(page, "s.pickTeammate = () => Promise.resolve(1); s.menu = 'busy'; s.switchInBattle();");
    const swapped = await hurt();
    expect([swapped[0], swapped[1] > 0, swapped[2]]).toEqual([0, true, 0]);
    // en gaat hij neer aan zijn eigen bom terwijl jij wisselt, dan heb je gewonnen
    await setup(page, "s.enemy.hp = 40; s.enemy.stun = 1; s.pickTeammate = () => Promise.resolve(0); s.menu = 'busy'; s.switchInBattle();");
    await waitForMenu(page, 'relic');
    expect(await get('[!!s.tankTag, !!s.tankGun?.shell, s.party.every(f => f.hp === f.maxHp)]')).toEqual([false, false, true]);
    expect(errors).toEqual([]);
  });

  /** Wave 80 in Sky Canyon: de Egg Saucer, met schilden van 200 HP. Hij pakt altijd de eerste van je bank, en de wind waait alleen als de test dat wil. */
  async function meetSaucer(page: Page) {
    await setup(page, "s.mainBossRoll = () => 0.5; s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.effectRoll = () => 0.99; s.preyRng = () => 0; s.party.forEach(f => { f.level = 80; f.hp = f.maxHp; f.boost = 6; }); s.zoneOrder = ['route99', 'leafforest', 'sunset', 'musicplant', 'toy', 'iceparadise', 'twinkle', 'skycanyon', 'hotcrater']; s.wave = 80; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.segments, s.parNow()]; })).toEqual(['Egg Saucer', 'fly', 'bigHand', 7, 12]);
    await setup(page, "for (const id of ['saucerBeam', 'saucerPunch']) window.MOVES[id].accuracy = 1000; Object.defineProperty(s.enemy, 'maxHp', { get: () => 1400 }); s.enemy.hp = 1400; s.relicState.wind = 0;");
  }
  /** Zijn hand: [stap, wie erin zit, en de tagjes: schilden, beurten, en wat hij deze beurt doet]. */
  const hand = (page: Page) => page.evaluate(() => {
    const s = (window as any).game.scene.getScene('Battle');
    return [s.enemy.rule.phase, s.party.filter((f: any) => f.held).map((f: any) => f.def.id).join(), s.gripped.length, ...[0, 1, 2].map(i => s.gripTags[i]?.name ?? null)];
  });
  /** Een beurt zonder wind, met iedereen op volle HP. */
  const saucerTurn = (page: Page, power: number, wind = 0) => turn(page, `s.relicState.wind = ${wind}; s.party.forEach(f => { if (!f.fainted) f.hp = f.maxHp; f.stages.def = 0; }); s.enemy.stages.def = 0; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: ${power} });`);

  test('wave 80 in Sky Canyon, The Big Hand: 2 shields in 2 turns free your teammate, too late is a KO, and a gust opens the hand too', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await setup(page, "const was = s.gripTag.bind(s); s.__tags = []; s.gripTag = (i, word, ...more) => { if (word && s.__tags.at(-1) !== word) s.__tags.push(word); return was(i, word, ...more); };");
    await meetSaucer(page);
    await expect.poll(() => hand(page)).toEqual(['reach', '', 0, null, null, 'GRABS THIS TURN']);
    // (die tag klopt meteen: er stond niet eerst even iets anders)
    expect(await get('s.__tags')).toEqual(['GRABS THIS TURN']);
    // hij grijpt na jouw move, en dat is zijn hele beurt: je fighter voelt niks
    await saucerTurn(page, 1);
    await expect.poll(() => hand(page)).toEqual(['hold', 'tails', 1, 'SHIELDS 0/2', '2 TURNS', null]);
    expect(await get('[s.player.hp === s.player.maxHp, s.freeMates().map(f => f.def.id).join(), !!s.intentFx]')).toEqual([true, 'knuckles', false]);
    // een schild: nog een te gaan, en dit is de laatste beurt
    await setup(page, 's.enemy.hp = 1230;');
    expect(await get('[1, 60].map(power => s.ruleHint({ ...window.MOVES.spinAttack, power })[0])')).toEqual(['NO SHIELD', 'SHIELDS 1/2']);
    await saucerTurn(page, 60);
    expect(await get('[s.enemy.hp, s.enemy.shieldsBroken]')).toEqual([1200, 1]);
    await expect.poll(() => hand(page)).toEqual(['hold', 'tails', 1, 'SHIELDS 1/2', 'KO THIS TURN!', null]);
    expect(await get('!!s.intentFx')).toBe(true);
    // het tweede schild: de hand laat los, en de beurt erna wil hij weer iemand pakken
    await setup(page, 's.enemy.hp = 1005;');
    expect(await get('s.ruleHint({ ...window.MOVES.spinAttack, power: 60 })[0]')).toBe('IT LETS GO');
    await saucerTurn(page, 60);
    expect(await get('s.party.every(f => f.hp > 0)')).toBe(true);
    await expect.poll(() => hand(page)).toEqual(['reach', '', 0, null, null, 'GRABS THIS TURN']);
    // te laat: na twee beurten knijpt hij dicht
    for (let i = 0; i < 3; i++) await saucerTurn(page, 1);
    expect(await get("[s.party.map(f => f.hp > 0), s.log.rows.filter(r => r.turn === s.log.turn - 1).flatMap(r => [r.title, ...r.chips.map(c => c.t)]).filter(t => /Squeeze|KO!/.test(t))]")).toEqual([[true, false, true], ['Squeeze', 'KO!']]);
    // de windstoot blaast de hand open, en wie erin zat valt op de plek van je fighter
    await saucerTurn(page, 1);
    await expect.poll(() => hand(page)).toEqual(['hold', 'knuckles', 1, 'SHIELDS 0/2', '2 TURNS', null]);
    await saucerTurn(page, 1, 3);
    expect(await get('[s.player.def.id, s.party.map(f => f.held), s.relicState.wind]')).toEqual(['knuckles', [false, false, false], 0]);
    await expect.poll(() => hand(page)).toEqual(['reach', '', 0, null, null, 'GRABS THIS TURN']);
    expect(errors).toEqual([]);
  });

  test('wave 80 in Sky Canyon, The Big Hand: the last shield grabs your whole bench and then it explodes; survive that and you win', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await meetSaucer(page);
    await setup(page, 's.enemy.shieldsBroken = 5; s.enemy.hp = 205;');
    await saucerTurn(page, 60);
    expect(await get('[s.enemy.shieldsBroken, s.enemy.enraged, s.enemy.rule.armed]')).toEqual([6, true, true]);
    await expect.poll(() => hand(page)).toEqual(['doom', 'tails,knuckles', 2, null, null, 'EXPLODES THIS TURN!']);
    // niemand om mee te wisselen of een team move mee te doen: dat kost je geen beurt
    await setup(page, "s.teamGauge = 12; s.__round = s.roundNo; s.switchInBattle();");
    expect(await get('[s.freeMates().length, s.noMate(), s.player.def.id, s.menu, s.roundNo - s.__round]')).toEqual([0, 'The hand has Tails and Knuckles', 'sonic', 'command', 0]);
    await setup(page, 's.teamGauge = 0;');
    expect(await get('[s.ruleHint({ ...window.MOVES.spinAttack, power: 1 }) ?? null, s.ruleHint({ ...window.MOVES.spinAttack, power: 400 })[0]]')).toEqual([null, 'BEATS IT']);
    // de knal kost de helft van je max HP; je staat nog, dus je wint, en iedereen is weer vrij
    await setup(page, "s.__hurt = -1; const was = s.afterBlast.bind(s); s.afterBlast = (a, t) => { s.__hurt = t.maxHp - t.hp - Math.ceil(t.maxHp / 2); return was(a, t); }; s.relicState.wind = 0; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });");
    await waitForMenu(page, 'relic');
    expect(await get('[s.__hurt, s.enemy.hp, s.party.every(f => !f.held && f.hp === f.maxHp), s.gripped.length]')).toEqual([0, 0, true, 0]);
    expect(errors).toEqual([]);
  });

  test('wave 80 in Sky Canyon, The Big Hand: KO\'d by the blast is a lost run, and the hand drops the last one who can fight', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await meetSaucer(page);
    // je fighter gaat KO terwijl de enige die nog kan vechten in de vuist zit: de hand laat vallen
    await setup(page, 's.party[2].hp = 0; s.refreshPartyHeads();');
    await saucerTurn(page, 1);
    expect(await hand(page)).toEqual(['hold', 'tails', 1, 'SHIELDS 0/2', '2 TURNS', null]);
    await turn(page, "s.relicState.wind = 0; s.player.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });");
    expect(await get('[s.player.def.id, s.party.map(f => f.hp > 0), s.party.some(f => f.held)]')).toEqual(['tails', [false, true, false], false]);
    // bij het laatste schild neemt hij iedereen mee
    await setup(page, "s.party.forEach(f => { f.hp = f.maxHp; }); s.refreshPartyHeads(); s.enemy.rule.phase = 'reach'; s.enemy.rule.prey = 2; s.enemy.shieldsBroken = 5; s.enemy.hp = 205; s.enemy.stages.def = 0;");
    await turn(page, 's.relicState.wind = 0; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 90 });');
    expect(await get('[s.enemy.rule.armed, s.party.filter(f => f.held).length]')).toEqual([true, 2]);
    await setup(page, "s.relicState.wind = 0; s.player.hp = 5; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });");
    await expect.poll(() => activeScenes(page), { timeout: 40_000 }).toContain('Summary');
    expect(await get('[s.party.every(f => f.hp <= 0), s.enemy.rule.blown, s.defeatedBy]')).toEqual([true, true, 'Egg Saucer']);
    expect(errors).toEqual([]);
  });

  /** De eindbaas, wave 90: met een team van level 80 meteen bij de twee vuisten van de Hyper Eggrobo. Sonic heeft dan nog 150 HP en Tails is KO. */
  async function meetFists(page: Page) {
    await setup(page, "s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.effectRoll = () => 0.99; s.party.forEach(f => { f.level = 80; f.hp = f.maxHp; f.boost = 6; }); s.wave = 90; s.resumeInBattle = true; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.enemy.name, s.enemy.rule.id, s.enemy.segments, s.parNow()]; })).toEqual(['Super Egg Robo Z', 'itLearns', 6, 16]);
    await setup(page, "for (const id of ['fistSmash', 'fistJam', 'hyperMines']) window.MOVES[id].accuracy = 1000; s.party[1].hp = 0; s.player.hp = 150; s.enemy.hp = 0; s.menu = 'busy'; s.winWave();");
    await waitForMenu(page, 'command');
  }
  /** Wie er voor je held staat, en per vuist waar hij is: 'front', 'behind', 'alone' of 'gone' (links de Smash Fist, rechts de Jammer Fist). */
  const fists = (page: Page) => page.evaluate(() => {
    const s = (window as any).game.scene.getScene('Battle');
    return [s.frontFist()?.f.name ?? null, ...s.foeSlots.map((sl: any) => (sl.gone ? 'gone' : sl.f.rule.phase))];
  });
  /** Een beurt tegen de vuisten of Eggman, met iedereen die nog staat op volle HP. */
  const hyperTurn = (page: Page, power: number) => turn(page, `s.party.forEach(f => { if (!f.fainted) f.hp = f.maxHp; }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: ${power} });`);

  test('wave 90, the Hyper Eggrobo: a fist on each side, turning around is free, the last fist resets a raised stat, and then Eggman is open', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await meetFists(page);
    // tussen de delen geneest er niemand, en wie KO was blijft liggen
    expect(await get('[s.player.hp, s.party.map(f => f.hp > 0), s.foeSlots.map(sl => [sl.f.name, sl.f.type, sl.f.segments])]')).toEqual([150, [true, false, true], [['Smash Fist', 'power', 4], ['Jammer Fist', 'fly', 4]]]);
    expect(await fists(page)).toEqual(['Jammer Fist', 'behind', 'front']);
    // omdraaien kost geen beurt: met B, of met een klik op de vuist achter je
    const round = await get<number>('s.roundNo'), box = (await page.locator('canvas').boundingBox())!;
    await press(page, 'b');
    expect(await fists(page)).toEqual(['Smash Fist', 'front', 'behind']);
    await page.waitForTimeout(600);
    await page.mouse.click(box.x + box.width * (365 / 480), box.y + box.height * (136 / 270));
    await expect.poll(() => fists(page)).toEqual(['Jammer Fist', 'behind', 'front']);
    expect(await get('[s.menu, s.roundNo]')).toEqual(['command', round]);
    // allebei slaan ze elke beurt, eerst de vuist waar je naar kijkt
    await setup(page, "s.__acts = []; const was = s.act.bind(s); s.act = (a, ...rest) => { if (!s.party.includes(a)) s.__acts.push(`${a.name} ${a.rule?.phase}`); return was(a, ...rest); };");
    await hyperTurn(page, 1);
    expect(await get('s.__acts')).toEqual(['Jammer Fist front', 'Smash Fist behind']);
    // een vuist stuk: je kijkt vanzelf naar de andere, en die zet een verhoogde stat terug op 0
    await setup(page, 's.__acts = []; s.enemy.shieldsBroken = 3; s.enemy.hp = 1; for (const k of Object.keys(s.player.stages)) s.player.stages[k] = 0; s.player.stages.atk = 2;');
    await hyperTurn(page, 90);
    expect(await get('[s.__acts, s.player.stages.atk]')).toEqual([['Smash Fist alone'], 0]);
    expect(await fists(page)).toEqual(['Smash Fist', 'alone', 'gone']);
    // allebei stuk: Eggman zelf, zonder schilden en met drie beurten op de klok
    await setup(page, 's.enemy.shieldsBroken = 3; s.enemy.hp = 1;');
    await hyperTurn(page, 90);
    expect(await get('[s.enemy.name, s.enemy.type, s.enemy.rule.id, s.enemy.rule.left, s.stage.part, s.foeSlots.length]')).toEqual(['Dr. Eggman', 'speed', 'lastStand', 3, 'egg', 0]);
    // en één harde klap is genoeg om de run te winnen
    await setup(page, 's.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 5 });');
    await expect.poll(() => activeScenes(page), { timeout: 40_000 }).toContain('Ending');
    expect(errors).toEqual([]);
  });

  test('wave 90, the Hyper Eggrobo: attacking and switching both cost one of the three last turns, and at zero the run is lost', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    await meetFists(page);
    await setup(page, "s.menu = 'busy'; s.foeSlots.forEach(sl => { sl.f.hp = 0; }); s.foesDown().then(() => s.winWave());");
    await waitForMenu(page, 'command');
    expect(await get('[s.stage.part, s.enemy.rule.left, s.player.hp]')).toEqual(['egg', 3, 150]);
    await hyperTurn(page, 1);
    expect(await get('[s.enemy.rule.left, s.player.def.id]')).toEqual([2, 'sonic']);
    await setup(page, 's.party.forEach(f => { if (!f.fainted) f.hp = f.maxHp; });');
    await press(page, 'ArrowRight', 'z');       // Party
    await waitForMenu(page, 'choice');
    await press(page, 'z');                     // de enige die nog kan: Knuckles
    await expect.poll(() => get('[s.menu, s.player.def.id, s.enemy.rule.left]'), { timeout: 30_000 }).toEqual(['command', 'knuckles', 1]);
    await setup(page, 's.party.forEach(f => { if (!f.fainted) f.hp = f.maxHp; }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1 });');
    await expect.poll(() => activeScenes(page), { timeout: 40_000 }).toContain('Summary');
    expect(await page.evaluate(() => { const d = (window as any).game.scene.getScene('Summary').data_; return { victory: !!d.victory, wave: d.wave, defeatedBy: d.defeatedBy }; })).toEqual({ victory: false, wave: 90, defeatedBy: 'Hyper Eggrobo' });
    expect(errors).toEqual([]);
  });

  test('rewards: REROLL and SKIP below the cards; SKIP takes nothing and goes on', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    await setup(page, "s.menu = 'busy'; s.rings = 500; s.bag = {}; s.openRewards();");
    await waitForMenu(page, 'reward');
    const st = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { row: s.rewardRow, cursor: s.cursor, rings: s.rings, rerolls: s.rerolls, wave: s.wave }; });
    await press(page, 'ArrowDown', 'ArrowDown');   // van de middelste kaart langs de onderste naar REROLL
    expect(await st()).toMatchObject({ row: 2, cursor: 0 });
    await press(page, 'z');
    await expect.poll(async () => (await st()).rerolls).toBe(1);
    const { rings } = await st();
    expect(rings).toBeLessThan(500);
    await press(page, 'ArrowUp', 'x');             // X wijst SKIP aan, meer niet
    expect(await st()).toMatchObject({ row: 2, cursor: 1, rings });
    await press(page, 'z');
    await expect.poll(async () => (await st()).wave).toBe(2);
    expect((await st()).rings).toBe(rings);
    await waitForMenu(page, 'choice');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').panelBar.visible)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('sonic factory: all nine monitors, the calm and wild ones open; ZONES shows both, INFO opens the window (the other zone in its header), a click takes you there', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'amy']);
    await setup(page, "s.zoneOrder = ['route99', 'leafforest', 'musicplant', 'toy', 'sunset', 'twinkle', 'iceparadise', 'hotcrater', 'skycanyon']; s.went = 0; void s.showMap('leafforest', 'musicplant', 2, [{ zone: 'musicplant', wild: true }, { zone: 'toy', wild: false }]).then(o => { s.went = o; });");
    await expect.poll(() => activeScenes(page)).toContain('Factory');
    await page.waitForTimeout(700);
    // the whole row stays (9 zones and the final at the end); the two choices are open in their own spots (Music Plant = Wild, Toy Kingdom = Calm)
    const tvs = await page.evaluate(() => (window as any).game.scene.getScene('Factory').tvs.map((t: any) => `${t.m.zone}:${t.m.state}${t.m.option ? (t.m.option.wild ? ':wild' : ':calm') : ''}`).join(' '));
    expect(tvs).toBe('route99:clear leafforest:clear sunset:locked musicplant:open:wild toy:open:calm twinkle:locked iceparadise:locked hotcrater:locked skycanyon:locked final:locked');
    const windows = () => page.evaluate(() => (window as any).game.scene.getScene('Factory').children.list.filter((o: any) => o.depth === 41).length);
    // ZONES (B): both zones in a band; INFO (I) opens the window of the chosen one (Toy Kingdom, left)
    await press(page, 'b', 'i');
    await expect.poll(windows).toBe(1);
    // tabs: arrows go through them (Toy Kingdom: the effect, 6 balls, Calm and the badniks), the window stays open
    const texts = () => page.evaluate(() => { const out: string[] = []; const walk = (o: any) => { if (o.text) out.push(o.text); (o.list ?? []).forEach(walk); }; walk((window as any).game.scene.getScene('Factory').children.list.find((o: any) => o.depth === 41)); return out; });
    expect((await texts()).filter(t => t === 'GACHAPOP')).toHaveLength(3);   // in the header, on the tab and as the heading
    expect((await texts()).filter(t => t === 'GROOVE')).toHaveLength(1);     // the other zone, dark in the header
    await press(page, 'ArrowUp');
    expect((await texts()).filter(t => t === 'BADNIKS')).toHaveLength(2);
    await press(page, 'ArrowUp');
    expect((await texts()).join(' ')).toContain('CALM AREA');
    expect(await windows()).toBe(1);
    // right / left switches the window to the other zone, and back; so does a click on the other zone in the header
    await press(page, 'ArrowRight');
    expect((await texts()).filter(t => t === 'GROOVE')).toHaveLength(3);
    await press(page, 'ArrowLeft');
    expect((await texts()).filter(t => t === 'GACHAPOP')).toHaveLength(3);
    const box = (await page.locator('canvas').boundingBox())!;
    await page.mouse.click(box.x + box.width * (400 / 480), box.y + box.height * (40 / 270));
    await expect.poll(async () => (await texts()).filter(t => t === 'GROOVE').length).toBe(3);
    await press(page, 'x');
    await expect.poll(windows).toBe(0);
    expect(await activeScenes(page)).toContain('Factory');
    // with the mouse: a click on the right zone (Music Plant) takes you there
    await page.mouse.click(box.x + box.width * (360 / 480), box.y + box.height * (133 / 270));
    await expect.poll(() => inBattle(page, 's.went && s.went.zone'), { timeout: 20_000 }).toBe('musicplant');
    expect(errors).toEqual([]);
  });

  test('start relic in the sonic factory: Tails waits on your path, you pick a relic while the hub stays, he tells you the way, then the zones', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    // (de tests slaan de start normaal over; hier niet)
    await page.evaluate(() => {
      (window as any).__skipStartRelic = false;
      const g = (window as any).game;
      g.scene.getScenes(true).forEach((sc: { scene: { key: string } }) => g.scene.stop(sc.scene.key));
      g.scene.start('Battle', { party: ['sonic', 'tails', 'knuckles'] });
    });
    await expect.poll(() => activeScenes(page), { timeout: 30_000 }).toContain('Factory');
    const fac = (code: string) => page.evaluate(c => new Function('f', `return ${c}`)((window as any).game.scene.getScene('Factory')), code);
    await expect.poll(() => fac('!!f.body && f.body.ground')).toBe(true);
    // Tails wacht; de chao, ZONES en TRAIN nog niet (B doet niks)
    expect(await fac('[f.gift.waiting, f.chao.visible, f.zones.visible]')).toEqual([true, false, false]);
    await press(page, 'b');
    expect(await fac('f.mode')).toBe('walk');
    // naar links: bij Tails blijft Sonic staan en komt het venster
    await page.keyboard.down('ArrowLeft');
    await expect.poll(() => fac('f.mode'), { timeout: 10_000 }).toBe('relic');
    await page.keyboard.up('ArrowLeft');
    expect(await fac('f.body.vx')).toBe(0);
    expect(await inBattle(page, 's.relics.length')).toBe(0);
    await page.waitForTimeout(600);
    // de tweede kaart (Fly) nemen
    const want = await fac("f.d.startRelic.options[1].id") as string;
    await press(page, 'ArrowRight', 'z');
    await expect.poll(() => inBattle(page, 's.relics.join()')).toBe(want);
    expect(await fac('[f.mode, f.zones.visible]')).toEqual(['walk', true]);
    // de training is bij het eerste bezoek nog dicht: geen TRAIN bovenin, en V opent niks
    expect(await fac("f.zones.btns.map(b => b.label).join()")).toBe('ZONES');
    await press(page, 'v');
    expect(await fac('[f.mode, !!f.training]')).toEqual(['walk', false]);
    // dan vertelt Tails waar alles is (de chao komt pas bij het volgende bezoek); ZONES werkt ook al terwijl hij praat
    await expect.poll(() => fac('!!f.talk'), { timeout: 10_000 }).toBe(true);
    expect(await fac('f.chao.visible')).toBe(false);
    // naar de eerste zone: daar licht RELICS alleen op (NEW RELIC! stond al in de Factory)
    await press(page, 'b');
    await page.waitForTimeout(450);
    await press(page, 'z');
    await expect.poll(() => activeScenes(page), { timeout: 15_000 }).not.toContain('Factory');
    await waitForMenu(page, 'command');
    expect(await inBattle(page, '[s.wave, s.relics.join(), !!s.pendingRelic]')).toEqual([1, want, false]);
    expect(errors).toEqual([]);
  });

  test('sounds do not pile up while you are in another window', async ({ page }) => {
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    const added = await page.evaluate(async () => {
      const g = (window as any).game, s = g.scene.getScene('Battle');
      (window as any).settings.sfxVolume = 5;
      let n = 0;
      const add = g.sound.add.bind(g.sound);
      g.sound.add = (...a: unknown[]) => { n++; return add(...a); };
      await g.sound.context.resume();
      s.statArrows(s.hero, true);
      const here = n;
      window.dispatchEvent(new Event('blur'));     // ander venster: de browser zet het geluid stil
      await g.sound.context.suspend();
      await new Promise(r => setTimeout(r, 300));
      n = 0;
      for (let i = 0; i < 5; i++) s.statArrows(s.hero, true);
      return { here, state: g.sound.context.state, away: n, playing: g.sound.sounds.filter((x: any) => x.isPlaying).length };
    });
    expect(added).toEqual({ here: 1, state: 'suspended', away: 0, playing: 0 });
  });

  test('you can toss an item from the bag on the reward screen', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await setup(page, "s.enemy.hp = 1; s.bag = { healthRing: 1 };");
    await press(page, 'z', 'ArrowRight', 'z');
    await waitForMenu(page, 'reward');
    await press(page, 'c');                       // tas open in weggooi-stand
    await waitForMenu(page, 'bag');
    await press(page, 'x');                       // terug zonder iets weg te gooien
    await waitForMenu(page, 'reward');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').bag)).toEqual({ healthRing: 1 });
    await press(page, 'c');
    await waitForMenu(page, 'bag');
    await press(page, 'z');                       // Health Ring weg
    await waitForMenu(page, 'reward');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').bag)).toEqual({});
  });

  test('Shadow: the Super power lasts 2 turns, counted from the ultimate', async ({ page }) => {
    test.setTimeout(120_000);
    await openGame(page);
    await startBattleWith(page, ['shadow', 'tails']);
    const superTurns = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').player.superTurns);
    await setup(page, 's.player.level = 30; s.player.boost = 6; s.player.hp = 9999; s.enemy.hp = 99999; s.runTurn(window.MOVES.superBarrage);');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    expect(await superTurns()).toBe(1);
    for (const left of [0]) {
      await setup(page, 's.runTurn(window.MOVES.spinAttack);');
      await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
      await waitForMenu(page, 'command');
      expect(await superTurns()).toBe(left);
    }
  });

  test('Cream: Chao Attack lowers the enemy ATK; Chao Blessing revives and powers up the team for 5 turns', async ({ page }) => {
    await openGame(page);
    await startBattleWith(page, ['cream', 'sonic', 'tails']);
    await setup(page, 's.enemy.hp = 9999; s.player.boost = 6; s.runTurn(window.MOVES.cheeseAttack);');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').enemy.stages.atk)).toBe(-1);
    // Sonic is gevallen: de ultimate zet hem weer op 50% HP en geeft het team 5 beurten extra schade
    await setup(page, 's.party[1].hp = 0; s.player.boost = 6; s.player.evade = 5; s.runTurn(window.MOVES.chaoAttack);');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    const after = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { hp: s.party[1].hp, max: s.party[1].maxHp, bless: s.buffs.blessTurns }; });
    expect(after.hp).toBe(Math.ceil(after.max * 0.5));
    expect(after.bless).toBe(5);
    // elke beurt van je team telt er één af
    await setup(page, 's.player.evade = 5; s.runTurn(window.MOVES.spinAttack);');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').buffs.blessTurns)).toBe(4);
  });

  /** "Will you switch characters?" before a wave: no. In a 2 vs 2 with a third teammate, `partner` is the key for who fights along. */
  const noSwitch = async (page: Page, partner?: string) => {
    await waitForMenu(page, 'choice');
    await press(page, 'ArrowDown', 'z');
    if (partner) {
      await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Battle').heroSlots.length), { timeout: 30_000 }).toBe(1);
      await waitForMenu(page, 'choice');
      await press(page, partner);
    }
    await waitForMenu(page, 'command');
  };
  /** Wave 2 of a zone with this effect, with a foe that can't hurt anyone. */
  const inZone = async (page: Page, zone: string) => {
    await setup(page, `s.zoneOrder = ['${zone}', ...s.zoneOrder.filter((z) => z !== '${zone}')]; s.wave = 2; s.duoRoll = () => 1; s.menu = 'busy'; s.startWave();`);
    await noSwitch(page);
    await setup(page, "s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0, priority: -9 });");
  };
  const colds = (page: Page) => page.evaluate(() => (window as any).game.scene.getScene('Battle').party.map((f: any) => f.cold));

  test('a one-shot win still ticks poison and freeze; poison leaves your last hero on 1 HP', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles']);
    await setup(page, "s.player.poison = 3; s.player.frozen = 2; s.player.hp = 2; s.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 9 });");
    await waitForMenu(page, 'reward');
    const p = await page.evaluate(() => { const f = (window as any).game.scene.getScene('Battle').player; return { poison: f.poison, frozen: f.frozen, hp: f.hp }; });
    expect(p).toEqual({ poison: 2, frozen: 1, hp: 1 });
    expect(errors).toEqual([]);
  });

  test('Twinkle Snow: one-shot wins tick Frostbite (and can KO), the bench warms up', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles', 'amy', 'cream']);
    await inZone(page, 'twinkle');
    const win = "s.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 9 });";
    await setup(page, `s.party[0].cold = 4; s.party[1].cold = 1; s.party[2].cold = 5; ${win}`);
    await waitForMenu(page, 'reward');
    expect(await colds(page)).toEqual([3, 3, 5]);
    // op 1: bevroren bij het winnen, en dan kies je wie er verder gaat
    await setup(page, "s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    await setup(page, `s.party[0].cold = 1; ${win}`);
    await waitForMenu(page, 'choice');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').player.hp)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('Hot Crater and Sky Canyon: a one-shot win still burns and moves the wind clock; the gust comes next wave', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['knuckles', 'amy']);
    const win = "s.enemy.hp = 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 9 });";
    await inZone(page, 'hotcrater');
    await setup(page, `s.player.hp = s.player.maxHp; s.player.gainExp = () => 0; s.__full = s.player.maxHp; ${win}`);
    await waitForMenu(page, 'reward');
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.player.hp < s.__full; })).toBe(true);
    await inZone(page, 'skycanyon');
    const wind = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.relicState.wind, s.player.def.id]; });
    const [, who] = await wind();
    await setup(page, `s.relicState.wind = 1; ${win}`);
    await waitForMenu(page, 'reward');
    expect(await wind()).toEqual([2, who]);
    await setup(page, "s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    await setup(page, `s.relicState.wind = 3; ${win}`);
    await waitForMenu(page, 'reward');
    expect(await wind()).toEqual([4, who]);
    await setup(page, "s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    const after = await wind();
    expect(after[0]).toBe(0);
    expect(after[1]).not.toBe(who);
    expect(errors).toEqual([]);
  });

  test('relic damage bonuses add up; RELICS, BUFFS and BATTLE LOG open their windows', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    await setup(page, "s.relics = ['lifeBelt', 'darkGaiaShard', 'flameRing']; s.relicState.lifeBelt = 35;");
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.relicDmgBonus(s.player); })).toBeCloseTo(1.85, 5);
    const box = (await page.locator('canvas').boundingBox())!;
    const open = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').relicPick?.info);
    const click = (x: number, y: number) => page.mouse.click(box.x + box.width * (x / 480), box.y + box.height * (y / 270));
    for (const [x, k] of [[82, 'j'], [140, 'k'], [210, 'l']] as const) {   // RELICS, BUFFS, BATTLE LOG: met de muis en met de toets
      await click(x, 10);
      await expect.poll(open).toBe(true);
      await press(page, 'x');
      await expect.poll(open).toBe(false);
      await press(page, k);
      await expect.poll(open).toBe(true);
      await click(5, 265);                        // ernaast klikken sluit
      await expect.poll(open).toBe(false);
    }
    // de log: wie deed wat, met de schade in procenten
    await setup(page, "s.relics = []; s.enemy.level = 30; s.enemy.hp = s.enemy.maxHp; s.pickEnemyMove = () => window.MOVES.harden; s.effectRoll = () => 1; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });");
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    const rows = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { rows: s.log.rows.filter((r: any) => r.kind === 'move').map((r: any) => ({ who: r.who.def.id, title: r.title, dmg: Math.round(r.dmg), turn: r.turn })), part: Math.round((1 - s.enemy.hp / s.enemy.maxHp) * 100) }; });
    expect(rows.rows).toContainEqual({ who: 'sonic', title: 'Attack', dmg: rows.part, turn: 1 });
    expect(rows.rows.map((r: { title: string }) => r.title)).toContain('Harden');
    expect(errors).toEqual([]);
  });

  test('relics: a rival offers 3; Phantom Ruby counts raised stats and can reset one; Rouge charges up at 3 stolen Boost', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['shadow', 'knuckles']);
    const offered = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').__opts);
    await setup(page, "s.chooseRelic = (o) => { s.__opts = o.length; return Promise.resolve(undefined); }; s.forceRival = true; s.pickRival = () => 'rouge'; s.wave = 15; s.relics = ['inhibitorRings']; s.player.boost = 5; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    const rouge = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { loot: s.enemy.loot, charged: s.enemy.charged, boost: s.player.boost }; });
    // ze begint met 3 gestolen Boost (Shadow stond op 5)
    expect(await rouge()).toEqual({ loot: 3, charged: false, boost: 2 });
    // een klap steelt met 50% kans (dobbelsteen vast: eerst wel, aan het eind niet)
    const hit = "s.effectRoll = () => 0; s.dodgeRoll = () => 1; s.player.hp = 9999; s.player.boost = 5; s.pickEnemyMove = () => ({ ...window.MOVES.secretKick, accuracy: 1000 });";
    await turn(page, `${hit} s.enemy.loot = 1; s.runTurn({ ...window.MOVES.chaosControl, power: 0, accuracy: 0, cost: 0, priority: 9 });`);
    expect(await rouge()).toEqual({ loot: 2, charged: false, boost: 4 });
    await turn(page, `${hit} s.runTurn({ ...window.MOVES.chaosControl, power: 0, accuracy: 0, cost: 0, priority: 9 });`);
    expect(await rouge()).toEqual({ loot: 0, charged: true, boost: 4 });
    await turn(page, `${hit} s.runTurn({ ...window.MOVES.chaosControl, power: 0, accuracy: 0, cost: 0, priority: 9 });`);
    expect(await rouge()).toEqual({ loot: 1, charged: false, boost: 4 });
    // geen diefstal: dan krijg je gewoon Boost voor de klap
    await turn(page, `${hit} s.effectRoll = () => 0.9; s.player.boost = 2; s.runTurn({ ...window.MOVES.chaosControl, power: 0, accuracy: 0, cost: 0, priority: 9 });`);
    expect(await rouge()).toEqual({ loot: 1, charged: false, boost: 3 });
    // Inhibitor Rings: Shadow houdt zijn verhogingen als hij wisselt
    await setup(page, "s.player.stages.atk = 2; s.player.stages.spd = -1; s.dropStages(s.player);");
    expect(await page.evaluate(() => { const st = (window as any).game.scene.getScene('Battle').player.stages; return [st.atk, st.spd]; })).toEqual([2, 0]);
    const win = "s.enemy.hp = 1; s.enemy.segments = 0; s.runTurn({ ...window.MOVES.homingAttack, accuracy: 1000, priority: 9, power: 900, cost: 0 });";
    await setup(page, win);
    await waitForMenu(page, 'reward');
    expect(await offered()).toBe(3);
    // Phantom Ruby: +5% DMG per verhoogd stapje; slaat hij toe (dobbelsteen: ja, en dan ATK), dan is ATK weg en SPD niet
    await setup(page, "s.relics = ['phantomRuby']; s.player.stages.atk = 2; s.player.stages.def = -1; s.player.stages.spd = 1;");
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return s.relicDmgBonus(s.player); })).toBeCloseTo(1.15, 5);
    await setup(page, "s.wave = 12; s.duoRoll = () => 1; s.menu = 'busy'; Object.defineProperty(s, 'sr', { configurable: true, get: () => () => 0.1, set() {} }); s.startWave();");
    await noSwitch(page);
    expect(await page.evaluate(() => { const st = (window as any).game.scene.getScene('Battle').player.stages; return [st.atk, st.def, st.spd]; })).toEqual([0, -1, 1]);
    expect(errors).toEqual([]);
  });

  test('Mimic Chip: your fighter gets every stat raise of a rival, and never goes round and round with Mirror Ice', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'knuckles']);
    /** [jouw fighter, de vijand]: [ATK, DEF, SPD] */
    const stages = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.player, s.enemy].map((f: any) => [f.stages.atk, f.stages.def, f.stages.spd]); });
    const wave = async (n: number, zone: string, rival: string) => {
      await setup(page, `s.zoneOrder = s.zoneOrder.filter((z) => z !== '${zone}'); s.zoneOrder.splice(${Math.ceil(n / 10) - 1}, 0, '${zone}'); s.wave = ${n}; s.relics = ['mimicChip']; s.forceRival = true; s.pickRival = () => '${rival}'; s.party.forEach(f => { f.level = 60; f.hp = f.maxHp; f.stages = { atk: 0, def: 0, spd: 0, acc: 0 }; }); s.menu = 'busy'; s.startWave();`);
      await noSwitch(page);
      // (geen counter-trait: een rival krijgt er een op geluk, en met Hardening komt er na drie klappen DEF bij)
      await setup(page, "s.dodgeRoll = () => 1; s.luckRoll = () => 0.99; s.enemy.hp = s.enemy.maxHp; for (const f of [s.enemy, ...s.party]) f.counters = [];");
    };
    const idle = '{ ...window.MOVES.bodyCheck, accuracy: 0 }';
    const both = (mine: string, his: string) => turn(page, `s.pickEnemyMove = () => (${his}); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 1, selfStages: ${mine} });`);
    // Amy komt binnen met ATK +1 (Warmed Up): die heb jij dan ook, en Rev Up kopieer je mee. Jouw eigen verhoging is alleen van jou
    await wave(15, 'sunset', 'amy');
    expect(await stages()).toEqual([[1, 0, 0], [1, 0, 0]]);
    await both('{}', 'window.MOVES.revUp');
    expect(await stages()).toEqual([[2, 0, 1], [2, 0, 1]]);
    await both('{ def: 1 }', idle);
    expect(await stages()).toEqual([[2, 1, 1], [2, 0, 1]]);
    // Ice Paradise: het ijs spiegelt wat een move bij zijn gebruiker verandert. Elke verhoging gaat een keer naar de andere kant, en blijft daar
    await wave(55, 'iceparadise', 'cream');
    expect(await stages()).toEqual([[0, 0, 0], [0, 0, 0]]);
    await both('{ spd: 1 }', idle);
    expect(await stages()).toEqual([[0, 0, 1], [0, 0, 1]]);
    await both('{}', 'window.MOVES.revUp');
    expect(await stages()).toEqual([[1, 0, 2], [1, 0, 2]]);
    await both('{ def: 1 }', 'window.MOVES.harden');
    expect(await stages()).toEqual([[1, 3, 2], [1, 3, 2]]);
    await both('{}', idle);
    expect(await stages()).toEqual([[1, 3, 2], [1, 3, 2]]);
    // Hardening (elke derde klap DEF +1) en een gebroken schild zijn geen move: die spiegelt het ijs niet, dus dan doet de chip het
    await setup(page, "s.enemy.counters = ['hardening']; s.enemy.hardHits = 2;");
    await both('{}', idle);
    expect(await stages()).toEqual([[1, 4, 2], [1, 4, 2]]);
    await setup(page, "s.rageRoll = () => 0; Object.defineProperty(s.enemy, 'maxHp', { get: () => 1000 }); s.enemy.shieldsBroken = 0; s.enemy.hp = 501;");
    await turn(page, `s.pickEnemyMove = () => (${idle}); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 20 });`);
    expect(await stages()).toEqual([[2, 4, 2], [2, 4, 2]]);
    expect(errors).toEqual([]);
  });

  test('Guardian Chao: watches over everyone who still stands for 5 turns, and does not revive', async ({ page }) => {
    await openGame(page);
    await startBattleWith(page, ['cream', 'sonic', 'tails']);
    await inZone(page, 'sunset');
    const turn = async (move: string) => {
      await setup(page, `s.enemy.hp = 9999; s.player.boost = 6; s.runTurn(window.MOVES.${move});`);
      await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
      await waitForMenu(page, 'command');
    };
    const guard = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.buffs.guardTurns, ...s.party.map((f: any) => f.chaoGuard)]; });
    await setup(page, 's.party[2].hp = 0;');
    await turn('guardianChao');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').party[2].hp)).toBe(0);
    expect(await guard()).toEqual([5, true, true, false]);
    for (let i = 0; i < 4; i++) await turn('spinAttack');
    expect(await guard()).toEqual([1, true, true, false]);
    await turn('spinAttack');
    expect(await guard()).toEqual([0, false, false, false]);
  });

  test('Chao Army stops Frostbite for 3 turns, then it comes back; Gachapop stays', async ({ page }) => {
    await openGame(page);
    await startBattleWith(page, ['cream', 'sonic', 'tails']);
    await inZone(page, 'twinkle');
    const zone = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [s.zoneCalm, s.fieldEffect?.kind ?? 'none']; });
    const turn = async (move: string) => {
      await setup(page, `s.enemy.hp = 9999; s.player.boost = 6; s.runTurn(window.MOVES.${move});`);
      await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
      await waitForMenu(page, 'command');
    };
    await turn('chaoArmy');
    expect(await zone()).toEqual([3, 'none']);
    await turn('spinAttack');
    await turn('spinAttack');
    expect(await zone()).toEqual([1, 'none']);
    await turn('spinAttack');
    expect(await zone()).toEqual([0, 'frostbite']);
    expect(await colds(page)).toEqual([5, 5, 5]);
    // (altijd de bal met rings: na de Eggman Jackpot mag je niet wisselen, en dan komt die vraag er ook niet)
    await setup(page, "s.forceBall = 'rings';");
    await inZone(page, 'toy');
    await turn('chaoArmy');
    expect(await zone()).toEqual([0, 'gacha']);
  });

  test('hitting the enemy does not give your character Boost (only getting hit does)', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    // de vijand mist gegarandeerd (evade), dus alleen de kosten van Homing Attack tellen
    await setup(page, 's.player.boost = 3; s.player.evade = 5; s.enemy.hp = 9999; s.runTurn(window.MOVES.homingAttack);');
    await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').player.boost)).toBe(2);
  });

  test('Chao Care also works from the bench, but weaker (1-5%, random)', async ({ page }) => {
    await openGame(page);
    await startBattleWith(page, ['sonic', 'cream']);
    await setup(page, 's.enemy.hp = 1; s.runTurn(window.MOVES.homingAttack);');
    await waitForMenu(page, 'reward');
    await fixReward(page);
    await press(page, 'z');
    await waitForMenu(page, 'choice');          // "Will you switch characters?"
    await setup(page, 's.party[0].hp = 10; s.party[1].hp = 10; s.careRoll = () => 0.5;');   // midden van 1-5% = 3%
    await press(page, 'ArrowDown', 'z');        // No: Sonic blijft, Cream zit op de bank
    await waitForMenu(page, 'command');
    const team = await page.evaluate(() => (window as any).game.scene.getScene('Battle').party.map((f: any) => ({ hp: f.hp, max: f.maxHp })));
    for (const f of team) expect(f.hp).toBe(10 + Math.ceil(f.max * 0.03));
  });

  test('everyone who fought in a wave gets the full EXP', async ({ page }) => {
    await openGame(page);
    await startRun(page);
    await press(page, 'ArrowRight', 'z');       // Party
    await waitForMenu(page, 'choice');
    await press(page, 'z');                     // Tails in, Sonic heeft al meegevochten
    await waitForMenu(page, 'command');
    const before = await page.evaluate(() => (window as any).game.scene.getScene('Battle').party.map((f: any) => f.level * 1000 + f.exp));
    await setup(page, 's.enemy.hp = 1; s.runTurn(window.MOVES.copterDive);');   // Tails: raakt altijd, gaat eerst
    await waitForMenu(page, 'reward');
    const after = await page.evaluate(() => (window as any).game.scene.getScene('Battle').party.map((f: any) => f.level * 1000 + f.exp));
    expect(after[0]).toBeGreaterThan(before[0]);   // Sonic (meegevochten)
    expect(after[1]).toBeGreaterThan(before[1]);   // Tails (in het veld)
    expect(after[2]).toBe(before[2]);              // Amy (bank, nog geen Exp. Share op wave 1)
  });
  // ------------------------------------------------------------- enemy-variatie
  /** Nieuwe wave tegen deze vijand (testmodus-haakje), en wachten tot je aan de beurt bent. */
  async function meet(page: Page, foe: string, extra = '') {
    await setup(page, `delete s.pickEnemyMove; s.forceFoe = '${foe}'; ${extra} s.wave = 12; s.menu = 'busy'; s.startWave();`);
    await waitForMenu(page, 'command');
  }
  async function turn(page: Page, js: string) {
    // (meteen kijken of de beurt begon: op een drukke pc kan een korte beurt al voorbij zijn voor de eerste blik van buiten)
    const begun = await page.evaluate(code => {
      const s = (window as any).game.scene.getScene('Battle');
      new Function('s', code)(s);
      return s.menu !== 'command';
    }, js);
    if (!begun) await expect.poll(async () => (await battle(page)).menu).not.toBe('command');
    await waitForMenu(page, 'command');
  }
  const foeState = (page: Page) => page.evaluate(() => {
    const b = (window as any).game.scene.getScene('Battle');
    return {
      foe: b.enemy.def.id, charged: b.enemy.charged, shell: b.enemy.shell, segments: b.enemy.segments, foeHp: b.enemy.hp,
      hp: b.player.hp, max: b.player.maxHp, boost: b.player.boost, poison: b.player.poison, frozen: b.player.frozen, stun: b.player.stun,
      badge: b.enemyBadge().text,
    };
  });
  const HIT = "{ ...window.MOVES.spinAttack, accuracy: 1000 }";

  test('badniks: Copter Octo charges up, Buzz Cannon poisons, Spike Mine pricks back', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['tails']);
    // Copter Octo: zijn ritme is Drill Ram -> Charge Up ("!" erboven) -> Drill Ram; de klap erna is dubbel en de lading is op
    await meet(page, 'octo');
    expect((await foeState(page)).badge).toBe('TRAITS');
    await turn(page, `s.enemy.hp = 9999; s.player.hp = 9999; s.enemy.patternStep = 1; s.runTurn(${HIT});`);
    expect((await foeState(page)).charged).toBe(true);
    await turn(page, `s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000 }); s.runTurn(${HIT});`);
    expect((await foeState(page)).charged).toBe(false);
    // Buzz Cannon: gif, 1/16 HP aan het eind van elke beurt
    await meet(page, 'bee');
    expect((await foeState(page)).badge).toBe('TRAITS');
    await turn(page, `s.enemy.hp = 9999; s.player.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.stingShot, accuracy: 1000 }); s.runTurn(${HIT});`);
    expect((await foeState(page)).poison).toBe(2);
    const before = await foeState(page);
    await turn(page, `s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0 }); s.runTurn(${HIT});`);
    const after = await foeState(page);
    expect(before.hp - after.hp).toBe(Math.max(1, Math.floor(after.max / 16)));
    expect(after.poison).toBe(1);
    // Spike Mine: wie hem raakt krijgt 1/8 van de schade terug
    // (het gif blijft aan je hangen, ook in het volgende gevecht: hier eerst weg, anders telt het mee)
    await page.evaluate(() => { (window as any).game.scene.getScene('Battle').player.poison = 0; });
    await meet(page, 'mine');
    await turn(page, `s.enemy.hp = 9999; s.player.hp = 500; s.pickEnemyMove = () => ({ ...window.MOVES.spikeBurst, accuracy: 0 }); s.runTurn(${HIT});`);
    const m = await foeState(page);
    expect(500 - m.hp).toBe(Math.max(1, Math.floor((9999 - m.foeHp) / 8)));
    // gif blijft hangen in het volgende gevecht (tot een Cure Ring of de zone-boss)
    await page.evaluate(() => { (window as any).game.scene.getScene('Battle').player.poison = 2; });
    await meet(page, 'frog');
    expect((await foeState(page)).poison).toBe(2);
    expect(errors).toEqual([]);
  });

  test('Homing Attack: 50% chance to home in again, without extra SPD', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    await meet(page, 'frog');
    const COUNT = "s.__hits = 0; if (!s.__orig) { s.__orig = s.doAttack.bind(s); s.doAttack = (...a) => { if (a[0] === s.player) s.__hits++; return s.__orig(...a); }; }";
    const hits = () => page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { hits: b.__hits, spd: b.player.stages.spd }; });
    const HOMING = "{ ...window.MOVES.homingAttack, accuracy: 1000 }";
    const QUIET = "s.enemy.hp = 9999; s.player.hp = 9999; s.player.boost = 6; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.tongueLash, accuracy: 0 });";
    await turn(page, `${COUNT} ${QUIET} s.extraRoll = () => 0; s.runTurn(${HOMING});`);
    expect(await hits()).toEqual({ hits: 2, spd: 1 });
    await turn(page, `${COUNT} ${QUIET} s.extraRoll = () => 0.99; s.runTurn(${HOMING});`);
    expect(await hits()).toEqual({ hits: 1, spd: 2 });
    expect(errors).toEqual([]);
  });

  test('Sonic Speed dodge: DODGE! animation, no damage, Sonic lands back on his spot', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    await meet(page, 'frog');
    const before = await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { x: b.hero.x, y: b.hero.y }; });
    await turn(page, "s.enemy.hp = 9999; s.player.hp = 9999; s.dodgeRoll = () => 0; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000, priority: 5 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0 });");
    const after = await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return { x: b.hero.x, y: b.hero.y, hp: b.player.hp }; });
    expect(after).toEqual({ ...before, hp: 9999 });
    expect(errors).toEqual([]);
  });

  test('rivals: 2 shields, Tails overcharges below half HP, Cream revives once and lowers your ATK', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    const rival = async (id: string) => {
      await setup(page, `delete s.pickEnemyMove; s.forceRival = true; s.pickRival = () => '${id}'; s.wave = 15; s.menu = 'busy'; s.startWave();`);
      await waitForMenu(page, 'command');
    };
    const st = () => page.evaluate(() => {
      const b = (window as any).game.scene.getScene('Battle');
      return { foe: b.enemy.def.id, segments: b.enemy.segments, trait: b.enemy.rivalTrait, badge: b.enemyBadge().text, foeHp: b.enemy.hp, foeMax: b.enemy.maxHp,
        stun: b.player.stun, atk: b.player.stages.atk };
    });
    await rival('tails');
    expect(await st()).toMatchObject({ foe: 'tails', segments: 2, trait: 'overcharge', badge: 'RIVAL', stun: 0 });
    // onder de helft: eerst een waarschuwing, de beurt erna slaat hij als eerste met Thunder Shoot en verlies je je beurt
    const ready = () => page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return [b.foeUltReady, b.foeUltUsed]; });
    await turn(page, "s.player.hp = 9999; s.dodgeRoll = () => 1; s.enemy.hp = Math.floor(s.enemy.maxHp * 0.45); s.enemy.segments = 0; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0 });");
    expect(await ready()).toEqual([true, false]);
    await turn(page, "s.__hp = s.enemy.hp; s.player.hp = 9999; s.player.stun = 0; s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000 });");
    expect(await ready()).toEqual([true, true]);
    expect(await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); return [b.enemy.hp === b.__hp, b.player.stun, b.player.hp < 9999]; })).toEqual([true, 0, true]);
    await rival('cream');
    expect(await st()).toMatchObject({ foe: 'cream', trait: 'chaoRevival' });
    // (Tails' Sabotage kan je ATK al verlaagd hebben: eerst weer op 0)
    await turn(page, "s.player.stun = 0; s.player.stages.atk = 0; s.enemy.hp = 1; s.player.hp = 9999; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.spinAttack, accuracy: 0 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 5 });");
    const after = await st();
    expect(after.foeHp).toBe(Math.ceil(after.foeMax / 2));
    expect(after.atk).toBe(-2);
    expect(errors).toEqual([]);
  });

  test("animations keep running while it is not your turn: Emerl's whole punch, and Super Sonic's hover", async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['shadow', 'tails', 'amy']);
    const get = <T>(js: string) => page.evaluate(js => new Function('s', `return ${js}`)((window as any).game.scene.getScene('Battle')), js) as Promise<T>;
    // (welke beeldjes voorbijkomen: vroeger brak elke klap van Emerl na het eerste beeldje af, omdat hij geen zit-animatie heeft)
    await setup(page, "s.dodgeRoll = () => 1; s.wave = 5; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    await setup(page, "s.__seen = {}; for (const x of [s.foe, s.hero]) x.on('animationupdate', (a, f) => { (s.__seen[a.key] ??= new Set()).add(f.index); });");
    await turn(page, "s.player.hp = 9999; s.enemy.boost = 6; s.pickEnemyMove = () => ({ ...window.MOVES.chaosControl, accuracy: 1000 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0 });");
    expect(await get("s.enemy.def.id + ' ' + [...(s.__seen.emerl_shadow_punch ?? [])].filter(i => i > 1).length")).toBe('emerl 5');
    // een super-vorm: zijn idle liep niet door zolang er iets anders gebeurde
    await setup(page, "s.menu = 'busy'; s.player.form = 'superShadow'; s.player.formTurns = 3; s.hero.play(s.player.anim('idle')); s.__seen = {};");
    await expect.poll(() => get<number>('(s.__seen.shadowss_idle ?? new Set()).size'), { timeout: 5_000 }).toBeGreaterThan(3);
    expect(errors).toEqual([]);
  });

  test('a rival that dodges Grab All does not freeze the game', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['silver', 'tails', 'amy']);
    await setup(page, "s.forceRival = true; s.pickRival = () => 'knuckles'; s.wave = 15; s.menu = 'busy'; s.startWave();");
    await noSwitch(page);
    // (Grab All zet het doelwit zelf weer thuis, en dat brak de sprong van het ontwijken af: dan ging het spel nooit verder)
    for (const id of ['grabAll', 'psychoSmash']) await turn(page, `s.player.hp = 9999; s.enemy.hp = 9999; s.enemy.evade = 1; s.dodgeRoll = () => 1; s.pickEnemyMove = () => ({ ...window.MOVES.spinAttack, accuracy: 0 }); s.runTurn({ ...window.MOVES.${id}, accuracy: 1000 });`);
    expect(await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return [Math.abs(s.foe.x - s.foeHome.x) < 1, Math.abs(s.foe.y - s.foeHome.y) < 1]; })).toEqual([true, true]);
    expect(errors).toEqual([]);
  });

  test('keys: every press counts once, also on a slow frame, and holding a key does not open and close a window over and over', async ({ page }) => {
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'amy']);
    // drie keer drukken binnen een beeldje (het spel hapert even): dat zijn drie drukken, geen negen
    const presses = await page.evaluate(() => {
      const s = (window as any).game.scene.getScene('Battle'); let n = 0;
      const count = () => { n++; };
      s.input.keyboard.on('keydown', count);
      for (const type of ['keydown', 'keyup', 'keydown', 'keyup', 'keydown', 'keyup']) {
        const e = new KeyboardEvent(type, { key: 'q', bubbles: true }); Object.defineProperty(e, 'keyCode', { get: () => 81 }); document.body.dispatchEvent(e);
      }
      s.input.keyboard.off('keydown', count);
      return n;
    });
    expect(presses).toBe(3);
    const open = (p: string) => page.evaluate(p => !!(window as any).game.scene.getScene('Battle')[p].open, p);
    for (const [k, p] of [['v', 'enemyPanel'], ['b', 'zonePanel']]) {
      // (tien keer omlaag zonder los: de eerste is de druk, de rest herhaalt)
      for (let i = 0; i < 10; i++) { await page.keyboard.down(k); await page.waitForTimeout(40); }
      await page.keyboard.up(k);
      expect(await open(p), k).toBe(true);
      await press(page, k);
      await expect.poll(() => open(p), { message: k }).toBe(false);
    }
    // een richting mag wel herhalen
    await setup(page, 's.__steps = 0; const m = s.moveCursor.bind(s); s.moveCursor = (...a) => { s.__steps++; return m(...a); };');
    for (let i = 0; i < 6; i++) { await page.keyboard.down('ArrowRight'); await page.waitForTimeout(60); }
    await page.keyboard.up('ArrowRight');
    await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Battle').__steps as number)).toBeGreaterThan(3);
  });

  test('rival talk: a short chat with portraits before the fight and after the win', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    await page.evaluate(() => { (window as any).settings.talk = 0; });   // gesprekjes aan (de andere tests zetten ze uit)
    const talking = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').talkBox);
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); s.forceRival = true; s.pickRival = () => 'knuckles'; s.wave = 15; s.menu = 'busy'; s.startWave(); });
    await expect.poll(talking, { timeout: 20_000 }).toBe(true);
    // regels afmaken / volgende, tot het gesprek klaar is (hoeveel keer hangt af van het gesprek en de snelheid)
    for (let i = 0; i < 20 && await talking(); i++) await press(page, 'z');
    await waitForMenu(page, 'command');
    expect(await talking()).toBe(false);
    // winnen: Knuckles praat nog even (X slaat het over)
    await setup(page, 's.enemy.hp = 1; s.enemy.rivalUsed = true; s.dodgeRoll = () => 1;');
    await press(page, 'z', 'ArrowRight', 'z');   // Homing Attack
    await expect.poll(talking, { timeout: 20_000 }).toBe(true);
    await press(page, 'x');
    await expect.poll(talking).toBe(false);
    expect(errors).toEqual([]);
  });

  test('rival talk: skipping right away (Backspace) does not freeze the game', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic']);
    await page.evaluate(() => { (window as any).settings.talk = 0; });
    const talking = () => page.evaluate(() => !!(window as any).game.scene.getScene('Battle').talkBox);
    await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); s.forceRival = true; s.pickRival = () => 'knuckles'; s.wave = 15; s.menu = 'busy'; s.startWave(); });
    await expect.poll(talking, { timeout: 20_000, intervals: [25] }).toBe(true);
    await page.keyboard.press('Backspace');   // nog voor de eerste regel er staat
    await waitForMenu(page, 'command');
    expect(errors).toEqual([]);
  });

  test('badniks: Shark Jet, Snow Bot and Shell Tank', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['tails']);
    // Shark Jet: geen Boost voor de klap en hij steelt er een (Spin Attack +1, dus netto gelijk)
    await meet(page, 'sharkjet');
    await turn(page, `s.enemy.hp = 9999; s.player.hp = 9999; s.player.boost = 3; s.pickEnemyMove = () => ({ ...window.MOVES.sharkRam, accuracy: 1000 }); s.runTurn(${HIT});`);
    expect((await foeState(page)).boost).toBe(3);
    // Snow Bot: bevriest je 3 beurten (SPD -3, minder schade; je verliest geen beurt). Het eind van de beurt telt al mee.
    await meet(page, 'snowman');
    await turn(page, `s.enemy.hp = 9999; s.player.hp = 9999; s.effectRoll = () => 0; s.pickEnemyMove = () => ({ ...window.MOVES.snowball, accuracy: 1000 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, priority: 5 });`);
    expect(await foeState(page)).toMatchObject({ frozen: 2, stun: 0 });
    await turn(page, `s.pickEnemyMove = () => ({ ...window.MOVES.snowball, accuracy: 0 }); s.runTurn(${HIT});`);
    expect(await foeState(page)).toMatchObject({ frozen: 1, stun: 0 });
    // (het ijs blijft hangen: voor de volgende vijand weg ermee)
    await page.evaluate(() => { (window as any).game.scene.getScene('Battle').player.frozen = 0; });
    // Shell Up (Shell Tank als boss): een schild breekt -> schelp + opgeladen Tank Slam (pas de beurt erna)
    await meet(page, 'turtle');
    await turn(page, `s.enemy.def = { ...s.enemy.def, trait: 'shellUp' }; s.enemy.segments = 4; s.enemy.hp = s.enemy.maxHp; s.player.hp = 9999; s.pickEnemyMove = () => ({ ...window.MOVES.shellCannon, accuracy: 0 }); s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 900, priority: 5 });`);
    expect(await foeState(page)).toMatchObject({ shell: true, charged: true });
    expect(await page.evaluate(() => { const b = (window as any).game.scene.getScene('Battle'); delete b.pickEnemyMove; return b.pickEnemyMove().id; })).toBe('tankSlam');
    expect(errors).toEqual([]);
  });

  test('test menu, MOVES tab: pick another move for a teammate, and reset', async ({ page }) => {
    const errors = trackErrors(page);
    await openGame(page, '/?test');
    await startBattleWith(page, ['tails', 'amy', 'knuckles']);
    const moves = () => page.evaluate(() => (window as any).game.scene.getScene('Battle').player.moves);
    await press(page, 't', 'ArrowDown', 'ArrowDown', 'ArrowRight');   // tab MOVES, op Tails
    await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'z');    // zijn derde move: Glove Punch
    await press(page, 'ArrowRight', 'z');                             // de keuze ernaast
    const picked = (await moves())[2];
    expect(picked).not.toBe('glovePunch');
    await press(page, 't', 'z');                                      // dicht, en in het Fight-menu staat de nieuwe move
    const shown = await page.evaluate(() => (window as any).game.scene.getScene('Battle').fightItems.map((t: any) => t.text).join('|'));
    expect(shown).toContain(await page.evaluate(id => (window as any).MOVES[id].name, picked));
    await press(page, 'x', 't', 'ArrowDown', 'ArrowDown');
    await page.evaluate(() => { const t = (window as any).game.scene.getScene('Battle').testMenu; t.press(t.btns.findIndex((b: any) => /original moves back/.test(b.info ?? ''))); });
    expect((await moves())[2]).toBe('glovePunch');
    expect(errors).toEqual([]);
  });

  test('badnik attacks: one hit each, and the badnik is back on its spot in its own pose (hit, miss and 3x speed)', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startRun(page);
    // Mogu graaft (onzichtbaar), Shell Tank verliest zijn schild (ander plaatje), Pengu glijdt (gedraaid), Leon wordt doorzichtig
    for (const [foe, move, miss, speed] of [['mogu', 'bodyCheck', false, 0], ['turtle', 'shellCannon', true, 0], ['penguin', 'bellySlide', false, 2], ['leon', 'bodyCheck', true, 2]] as const) {
      await setup(page, `s.forceFoe = '${foe}'; s.duoRoll = () => 1; s.wave = 2; s.menu = 'busy'; window.settings.battleSpeed = ${speed}; s.startWave();`);
      await expect.poll(async () => { if ((await battle(page)).menu === 'choice') await press(page, 'ArrowDown', 'z'); return (await battle(page)).menu; }, { timeout: 30_000 }).toBe('command');
      const r = await page.evaluate(async ([move, miss]) => {
        const s = (window as any).game.scene.getScene('Battle');
        let hits = 0;
        await s.foeAttack((window as any).MOVES[move as string], () => { hits++; }, miss);
        const f = s.foe;
        return { hits, x: Math.round(f.x - s.foeHome.x), angle: f.angle, scale: f.scaleY / s.enemy.def.scale, alpha: f.alpha, seen: f.visible, art: f.texture.key, hero: Math.round(s.hero.y - s.heroHome.y) };
      }, [move, miss]);
      expect(r, foe).toEqual({ hits: 1, x: 0, angle: 0, scale: 1, alpha: 1, seen: true, art: 'badniks', hero: 0 });
    }
    expect(errors).toEqual([]);
  });

  test('team select: the list scrolls when there are more characters than rows, with an arrow to the rest', async ({ page }) => {
    const errors = trackErrors(page);
    const st = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('CharSelect'); return { name: s.nameText.text, up: s.arrows.up.visible, down: s.arrows.down.visible, picked: s.picked.length }; });
    const open = async (url: string) => {
      await openGame(page, url);
      await page.evaluate(() => { (window as any).game.scene.getScene('Title').scene.start('CharSelect'); });
      await page.waitForFunction(() => !!(window as any).game.scene.getScene('CharSelect')?.arrows?.up);
      await page.waitForTimeout(700);
    };
    await open('/?test');                                  // testmodus: Silver staat als zevende in de lijst
    expect(await st()).toEqual({ name: 'SONIC', up: false, down: true, picked: 0 });
    for (let i = 0; i < 6; i++) await press(page, 'ArrowDown');
    expect(await st()).toEqual({ name: 'SILVER', up: true, down: false, picked: 0 });
    await press(page, 'z');                                // in de testmodus kan je hem al kiezen
    await expect.poll(async () => (await st()).picked).toBe(1);
    await press(page, 'ArrowDown');                        // rond: weer bovenaan
    expect(await st()).toEqual({ name: 'SONIC', up: false, down: true, picked: 1 });
    await open('/');                                       // gewoon spel: Silver staat er ook (op slot, tot je de game uitspeelt)
    expect(await st()).toEqual({ name: 'SONIC', up: false, down: true, picked: 0 });
    for (let i = 0; i < 6; i++) await press(page, 'ArrowDown');
    expect(await st()).toEqual({ name: '???', up: true, down: false, picked: 0 });
    expect(await page.evaluate(() => (window as any).game.scene.getScene('CharSelect').typeText.text)).toBe('BEAT THE GAME TO UNLOCK');
    expect(errors).toEqual([]);
  });

  test('Silver: his moves hit once and end tidy, debris goes up and down, and it follows him off the field', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await openGame(page, '/?test');
    await startBattleWith(page, ['silver', 'sonic', 'amy']);
    const play = (move: string, debris: number, miss = false) => page.evaluate(async ([move, debris, miss]) => {
      const s = (window as any).game.scene.getScene('Battle'), MOVES = (window as any).MOVES;
      Object.assign(s.player, { hp: s.player.maxHp, boost: 6, debris, level: 40 });
      s.enemy.hp = 5000; s.enemy.stun = 0; s.dodgeRoll = () => 1; s.hitShield = 0; s.enemy.shields = 0;
      await s.doAttack(s.player, s.enemy, { ...MOVES[move as string], accuracy: miss ? 0 : 100 });
      const h = s.hero, f = s.foe;
      return { hit: s.enemy.hp < 5000, debris: s.player.debris, hero: [Math.round(h.x - s.heroHome.x), Math.round(h.y - s.heroHome.y), h.angle, h.visible], foe: [Math.round(f.x - s.foeHome.x), f.angle], hud: s.cameras.getCamera('hud')?.alpha ?? 1 };
    }, [move, debris, miss] as const);
    const tidy = { hero: [0, 0, 0, true], foe: [0, 0], hud: 1 };
    expect(await play('spinAttack', 0)).toEqual({ hit: true, debris: 1, ...tidy });
    expect(await play('grabAll', 1)).toEqual({ hit: true, debris: 4, ...tidy });
    expect(await play('psychoSmash', 4)).toEqual({ hit: true, debris: 1, ...tidy });
    expect(await play('meteorSmash', 6)).toEqual({ hit: true, debris: 3, ...tidy });
    expect(await play('psychoSmash', 3, true)).toEqual({ hit: false, debris: 3, ...tidy });   // gemist: hij houdt zijn puin
    // Psychokinesis: alleen zijn eerste rake aanval van de wave geeft een stat, en hij houdt hem als hij wisselt (een Fly-vijand geeft crit-kans)
    const raised = await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), M = (window as any).MOVES, f = s.player, sum = () => f.stages.atk + f.stages.def + f.stages.spd, out: number[] = [];
      f.stages = { atk: 0, def: 0, spd: 0, acc: 0 }; f.critUp = 0; f.psychoDone = false; s.enemy.hp = 5000; s.enemy.typeOverride = 'power';
      for (const acc of [0, 100, 100]) { await s.doAttack(f, s.enemy, { ...M.spinAttack, accuracy: acc }); out.push(sum()); }
      await s.switchTo(s.party[1]); out.push(sum()); await s.switchTo(f);
      f.psychoDone = false; s.enemy.hp = 5000; s.enemy.typeOverride = 'fly';
      for (let i = 0; i < 2; i++) await s.doAttack(f, s.enemy, { ...M.spinAttack, accuracy: 100 });
      out.push(sum(), Math.round(f.critUp * 100));
      return out;
    });
    expect(raised).toEqual([0, 1, 1, 1, 1, 10]);
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').speedTagText)).toMatch(/^DEBRIS \d\/6$/);   // (de crit-kans staat niet op zijn tabje)
    // de crit-kans heeft een eigen rij op de statkaart, alleen als hij er iets bij heeft
    const card = (crit: number) => page.evaluate(crit => {
      const s = (window as any).game.scene.getScene('Battle'); s.player.critUp = crit; s.toggleStats(false); s.toggleStats(true);
      const t = s.statsLayer.list.filter((o: any) => o.type === 'Text').map((o: any) => o.text), i = t.indexOf('CRIT'); s.toggleStats(false);
      return i < 0 ? '' : t[i + 1];
    }, crit);
    expect([await card(0.1), await card(0)]).toEqual(['+10%', '']);
    // wisselen: het puin gaat met hem mee van het veld, en komt weer terug
    const rocks = await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), wait = (ms: number) => new Promise(r => setTimeout(r, ms));
      s.player.debris = 5; await wait(900); const a = s.orbits.size;
      await s.switchTo(s.party[1]); await wait(400); const b = s.orbits.size;
      await s.switchTo(s.party[0]); await wait(900);
      return [a, b, s.orbits.size, s.player.debris];
    });
    expect(rocks).toEqual([1, 0, 1, 5]);
    expect(errors).toEqual([]);
  });

  test('Silver: every move upgrade hits once and ends tidy; ESP Silver lasts 3 turns; Debris Storm keeps hitting from the bench', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = trackErrors(page);
    await openGame(page, '/?test');
    await startBattleWith(page, ['silver', 'sonic', 'amy']);
    const play = (move: string, debris: number) => page.evaluate(async ([move, debris]) => {
      const s = (window as any).game.scene.getScene('Battle'), m = (window as any).MOVES[move as string];
      Object.assign(s.player, { hp: s.player.maxHp, boost: 6, debris, level: 40 });
      s.enemy.hp = 5000; s.enemy.stun = 0; s.enemy.storm = 0; s.dodgeRoll = () => 1; s.hitShield = 0; s.enemy.shields = 0;
      await (m.multiHit ? s.multiAttack(s.player, s.enemy, m) : s.doAttack(s.player, s.enemy, { ...m, accuracy: 100 }));
      const h = s.hero, f = s.foe;
      return { hit: s.enemy.hp < 5000, debris: s.player.debris, hero: [Math.round(h.x - s.heroHome.x), Math.round(h.y - s.heroHome.y), h.angle, h.visible, h.depth], foe: [Math.round(f.x - s.foeHome.x), f.angle, f.visible, f.depth], hud: s.cameras.getCamera('hud')?.alpha ?? 1 };
    }, [move, debris] as const);
    const spot = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { hero: [0, 0, 0, true, s.hero.depth], foe: [0, 0, true, s.foe.depth], hud: 1 }; });
    for (const [move, from, to] of [['teleportDash', 2, 3], ['psychoshock', 1, 2], ['scrapMagnet', 1, 3], ['stormFront', 0, 6], ['holdSmash', 6, 4], ['grandMeteor', 6, 1], ['debrisStorm', 4, 1]] as const)
      expect(await play(move, from), move).toEqual({ hit: true, debris: to, ...spot });
    // de storm draait nu om de vijand: ook met Sonic in het veld raakt hij aan het eind van de beurt
    const storm = await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), e = s.enemy, silver = s.player;
      await s.switchTo(s.party[1]);
      const hp = e.hp, left = e.storm;
      await s.foeEndOfTurn();
      await s.switchTo(silver);
      return { left, now: e.storm, hit: e.hp < hp, around: s.storms.size };
    });
    expect(storm).toEqual({ left: 3, now: 2, hit: true, around: 1 });
    // It's No Use!: de klap doet niks en de vijand vliegt terug
    const caught = await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), M = (window as any).MOVES;
      s.enemy.hp = 5000; s.player.debris = 3; s.player.hp = s.player.maxHp;
      await s.doAttack(s.player, s.enemy, M.noUse);
      await s.doAttack(s.enemy, s.player, { ...M.bodyCheck, accuracy: 100 });
      return { safe: s.player.hp === s.player.maxHp, back: s.enemy.hp < 5000, debris: s.player.debris };
    });
    expect(caught).toEqual({ safe: true, back: true, debris: 1 });
    // ESP Silver: drie keer Mind Crush (elke beurt anders), en na 3 beurten weer gewoon
    const esp = await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), M = (window as any).MOVES, out: unknown[] = [];
      await s.doAttack(s.player, s.enemy, M.espSilver); await s.tickForm(s.player);
      for (const id of ['mindCrush', 'mindCrush', 'mindCrush']) {
        s.enemy.hp = 5000;
        await s.doAttack(s.player, s.enemy, M[id]);
        out.push([s.enemy.hp < 5000, s.player.debris, s.hero.texture.key]);
        await s.tickForm(s.player);
      }
      return { out, form: s.player.form, art: s.hero.texture.key };
    });
    expect(esp).toEqual({ out: [[true, 6, 'silveresp'], [true, 6, 'silveresp'], [true, 6, 'silveresp']], form: '', art: 'silver' });
    expect(errors).toEqual([]);
  });

  test('Power Glove at 3x speed: the thrown enemy stands upright on its own spot again', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['tails', 'sonic', 'amy']);
    const spot = await page.evaluate(async () => {
      const s = (window as any).game.scene.getScene('Battle'), MOVES = (window as any).MOVES;
      // 3x: de battle-snelheid zoals setActionSpeed hem tijdens een aanval zet
      const fast = s.setActionSpeed.bind(s);
      s.setActionSpeed = (who: unknown) => { fast(who); if (who) { s.tweens.timeScale = 3; s.time.timeScale = 3; } };
      s.enemy.hp = 9999;
      await s.doAttack(s.player, s.enemy, { ...MOVES.powerGlove, alwaysCrit: true });
      await new Promise(r => setTimeout(r, 900));
      return { angle: Math.round(s.foe.angle), x: Math.abs(s.foe.x - s.foeHome.x) < 2, y: Math.abs(s.foe.y - s.foeHome.y) < 6 };
    });
    expect(spot).toEqual({ angle: 0, x: true, y: true });
    expect(errors).toEqual([]);
  });

  test('team move in a solo battle: every attack fills the gauge, then pick a teammate; it takes your turn', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'shadow']);
    const st = () => page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { menu: s.menu, gauge: s.teamGauge, foe: s.enemy.hp, duo: s.duo, spd: s.player.stages.spd, stun: s.enemy.stun, round: s.roundNo, film: !!s.cam.film, hero: s.hero.visible }; });
    await setup(page, "s.enemy.maxHpBonus = 0; s.enemy.hp = 999; s.teamGauge = 11; s.updateGauge(); s.pickEnemyMove = () => window.MOVES.chargeUp; s.openCommand(0);");
    // Team kan nog niet; een aanval maakt de meter vol
    await press(page, 'z', 'z');
    await expect.poll(async () => (await st()).gauge, { timeout: 20_000 }).toBe(12);
    await waitForMenu(page, 'command');
    const before = await st();
    await setup(page, 's.enemy.hp = 999; s.openCommand(3);');
    await press(page, 'z');                             // Team: met wie?
    await waitForMenu(page, 'choice');
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').choiceRows.map((r: any) => r.label))).toEqual(['Tails', 'Shadow']);
    await press(page, 'ArrowRight', 'z');               // Shadow: Lone Wolf
    await page.waitForFunction(() => !!(window as any).game.scene.getScene('Battle').cam.film, null, { timeout: 10_000 });
    await page.waitForTimeout(900);
    await press(page, 'z');                             // overslaan
    await waitForMenu(page, 'command');
    const r = await st();
    expect(r.gauge).toBe(0);
    expect(r.foe).toBeLessThan(999);
    expect(r.spd).toBeGreaterThanOrEqual(2);            // Sonic wil hem overtreffen: SPD +2
    expect(r.round).toBe(before.round + 1);             // het was zijn beurt
    expect(r).toMatchObject({ duo: false, film: false, hero: true });
    expect(errors).toEqual([]);
  });

  test('duo battle: two enemies, a move and a target for each hero, a free team move, and the field goes back to normal', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    await startBattleWith(page, ['sonic', 'tails', 'amy']);
    const st = () => page.evaluate(() => {
      const s = (window as any).game.scene.getScene('Battle');
      return { menu: s.menu, duo: s.duo, heroes: s.heroSlots.map((x: any) => x.f.def.id), foes: s.foeSlots.map((x: any) => (x.gone ? 'down' : x.f.def.id)),
        picking: s.duoPicking, gauge: s.teamGauge, foeHp: s.foeSlots.map((x: any) => x.f.hp), foeMax: s.foeSlots.map((x: any) => x.f.maxHp) };
    });
    // de volgende wave is een duo (testmodus-haakje); geen wissel, Tails vecht mee
    await setup(page, "s.forceDuo = true; s.forceFoe = 'beetle'; s.wave = 3; s.menu = 'busy'; s.startWave();");
    await waitForMenu(page, 'choice');
    await press(page, 'ArrowDown', 'z');                // niet wisselen
    await waitForMenu(page, 'choice');
    await press(page, 'z');                             // Tails vecht mee
    await waitForMenu(page, 'command');
    let r = await st();
    expect(r.duo).toBe(true);
    expect(r.heroes).toEqual(['sonic', 'tails']);
    expect(r.foes).toHaveLength(2);
    expect(r.foeHp).toEqual(r.foeMax);                  // ze beginnen vol (met minder max-HP)
    // team-move: een gratis bonus, Sonic kiest daarna gewoon
    await setup(page, 's.teamGauge = 12; s.foeSlots.forEach(x => { x.f.hp = 999; }); s.openCommand(0);');
    await press(page, 'ArrowDown', 'ArrowRight');       // Team: het tekstvak legt uit wat Tornado Toss doet
    expect(await page.evaluate(() => (window as any).game.scene.getScene('Battle').msgRich.list.map((t: any) => t.text).join(' '))).toContain('TORNADO TOSS');
    await press(page, 'z');                             // de film begint
    await expect.poll(async () => (await st()).gauge, { timeout: 30_000 }).toBe(0);
    await page.waitForFunction(() => !!(window as any).game.scene.getScene('Battle').cam.film, null, { timeout: 10_000 });
    await page.waitForTimeout(900);
    await press(page, 'z');                             // overslaan: meteen de klap op beide vijanden
    await waitForMenu(page, 'command');
    r = await st();
    expect(r.picking).toBe(0);
    expect(r.foeHp[0]).toBeLessThan(999);
    expect(r.foeHp[1]).toBeLessThan(999);
    // alles staat weer zoals het was: de filmcamera weg, de HUD terug en de helden op hun plek; Sonic gaf iedereen SPD +1
    const after = await page.evaluate(() => { const s = (window as any).game.scene.getScene('Battle'); return { film: !!s.cam.film, hud: s.cam.hud.alpha, seen: s.heroSlots.every((x: any) => x.spr.visible && Math.abs(x.spr.x - x.home.x) < 2), spd: s.heroSlots.map((x: any) => x.f.stages.spd) }; });
    expect(after).toEqual({ film: false, hud: 1, seen: true, spd: [1, 1] });
    // beide vijanden flink geraakt, dan Sonic en Tails elk een aanval met een doelwit
    await setup(page, 's.foeSlots.forEach(x => { if (!x.gone) x.f.hp = 1; }); s.pickEnemyMove = () => window.MOVES.chargeUp;');
    // (een aanval kan missen: dan nog een ronde, tot beide vijanden neer zijn)
    for (let round = 0; round < 4; round++) {
      await press(page, 'z', 'z');                      // eerste held: Fight > Attack
      if ((await st()).menu === 'target') await press(page, 'z');
      if ((await st()).menu === 'command' && (await st()).picking === 1) {
        await press(page, 'z', 'z');                    // tweede held: Fight > Attack
        if ((await st()).menu === 'target') await press(page, 'z');
      }
      await expect.poll(async () => (await st()).menu, { timeout: 30_000 }).toMatch(/^(reward|command)$/);
      if ((await st()).menu === 'reward') break;
    }
    await waitForMenu(page, 'reward');
    r = await st();
    expect(r.duo).toBe(false);
    expect(errors).toEqual([]);
  });
});

/** Midden van een knop op het scherm (zie src/scenes/keyBar.ts), in pixels van de pagina. */
async function keyButton(page: Page, label: string) {
  const at = await page.evaluate(name => {
    const found: Array<[number, number]> = [];
    const walk = (o: any) => {
      if (!o.visible || o.alpha === 0) return;
      if (o.spots && o.zones) o.spots.forEach((sp: any, i: number) => { if (sp.b.label === name) { const b = o.zones[i].getBounds(); found.push([b.centerX, b.centerY]); } });
      o.list?.forEach(walk);
    };
    for (const sc of (window as any).game.scene.getScenes(true)) sc.children.list.forEach(walk);
    return found.pop();
  }, label);
  expect(at, `button ${label}`).toBeTruthy();
  return at!;
}
/** Wachten tot het titelscherm zover is (op een trage machine duurt dat langer). */
const titlePhase = (page: Page, phase: string) => expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Title').phase)).toBe(phase);
const inBattle = (page: Page, code: string) => page.evaluate(c => new Function('s', `return ${c}`)((window as any).game.scene.getScene('Battle')), code);

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 960, height: 540 } });
  test('touch only: pick a team, read before you take, go back, and target an enemy in a duo', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await openGame(page);
    const tap = async (x: number, y: number, ms = 350) => { await page.touchscreen.tap(x * 2, y * 2); await page.waitForTimeout(ms); };
    const button = async (label: string) => { const [x, y] = await keyButton(page, label); await tap(x, y); };
    await tap(240, 135); await titlePhase(page, 'intro');
    await tap(240, 135); await titlePhase(page, 'press');
    await tap(240, 210, 900); await titlePhase(page, 'menu');
    await tap(380, 207);                                // OPTIONS, de onderste
    await expect.poll(() => activeScenes(page)).toContain('Settings');
    await page.waitForTimeout(400);
    await button('BACK');
    await expect.poll(() => activeScenes(page)).not.toContain('Settings');
    await tap(400, 63);                                 // GAME START, de bovenste
    await expect.poll(() => activeScenes(page)).toContain('CharSelect');
    await page.waitForTimeout(700);
    const picked = () => page.evaluate(() => (window as any).game.scene.getScene('CharSelect').picked.join());
    await tap(330, 92);                                 // eerste tik: alleen kiezen
    expect(await picked()).toBe('');
    await tap(330, 92);                                 // nog een keer: erin
    expect(await picked()).toBe('tails');
    await startBattleWith(page, ['sonic', 'tails', 'amy']);
    await page.waitForTimeout(400);
    await tap(40, 257);                                 // "C stats"
    await expect.poll(() => inBattle(page, 's.statsLayer.visible')).toBe(true);
    await tap(150, 150);                                // ernaast tikken sluit het
    await expect.poll(() => inBattle(page, 's.statsLayer.visible')).toBe(false);
    await tap(340, 236);
    await expect.poll(() => inBattle(page, 's.menu')).toBe('fight');
    await tap(458, 259);                                // pijltje terug, rechtsonder in het kader
    await expect.poll(() => inBattle(page, 's.menu')).toBe('command');
    await tap(160, 257);                                // het ENEMY-paneel, en dicht door op het veld te tikken
    await expect.poll(() => inBattle(page, 's.enemyPanel.open')).toBe(true);
    await tap(330, 120);
    await expect.poll(() => inBattle(page, 's.enemyPanel.open')).toBe(false);
    // duo: tik op de tweede vijand zelf
    await setup(page, "s.forceDuo = true; s.forceFoe = 'beetle'; s.wave = 3; s.menu = 'busy'; s.startWave();");
    await waitForMenu(page, 'choice');
    await press(page, 'ArrowDown', 'z');
    await waitForMenu(page, 'choice');
    await press(page, 'z');
    await waitForMenu(page, 'command');
    await page.waitForTimeout(900);
    await tap(340, 236);
    await tap(60, 240);
    await expect.poll(() => inBattle(page, 's.menu')).toBe('target');
    const [x, y] = await inBattle(page, '(f => { const c = s.cameras.main; return [(f.x - c.worldView.x) * c.zoom, (f.y - 24 - c.worldView.y) * c.zoom]; })(s.foeSlots[1].spr)') as [number, number];
    await tap(x, y);
    await expect.poll(() => inBattle(page, 's.duoPicks[0].target')).toBe(1);
    await tap(274, 259);                                // pijltje terug in het tekstvak: de eerste held kiest opnieuw
    await expect.poll(() => inBattle(page, 's.duoPicking')).toBe(0);
    expect(errors).toEqual([]);
  });
});

test('controller (?test only): the buttons, holding X for the stats, and the stick', async ({ page }) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    const pad = { id: 'Backbone One (STANDARD GAMEPAD)', index: 0, connected: false, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    Object.assign(window, { pad });
    navigator.getGamepads = () => (pad.connected ? [pad as unknown as Gamepad] : []);
  });
  await openGame(page, '/?test');                       // (controllers werken voorlopig alleen met ?test)
  const hold = (i: number, on: boolean) => page.evaluate(([i, on]) => {
    const pad = (window as any).pad;
    if (!pad.connected) { pad.connected = true; window.dispatchEvent(new Event('gamepadconnected')); }
    pad.buttons[i as number] = { pressed: on, touched: on, value: on ? 1 : 0 };
  }, [i, on] as const);
  const push = async (i: number, ms = 350) => { await hold(i, true); await page.waitForTimeout(80); await hold(i, false); await page.waitForTimeout(ms); };
  const [A, B, X, LB, START] = [0, 1, 2, 4, 9];
  await push(A); await titlePhase(page, 'intro');
  await push(START); await titlePhase(page, 'press');
  await push(START, 900); await titlePhase(page, 'menu');
  await push(START);
  await expect.poll(() => activeScenes(page)).toContain('Settings');
  await push(B);
  await expect.poll(() => activeScenes(page)).not.toContain('Settings');
  await page.evaluate(() => { (window as any).pad.axes[1] = 1; });
  await page.waitForTimeout(150);
  await page.evaluate(() => { (window as any).pad.axes[1] = 0; });
  await page.waitForTimeout(150);
  await expect.poll(() => page.evaluate(() => (window as any).game.scene.getScene('Title').cursor)).toBe(1);
  await startBattleWith(page, ['sonic', 'tails']);
  await page.waitForTimeout(300);
  await hold(X, true);
  await expect.poll(() => inBattle(page, 's.statsLayer.visible')).toBe(true);
  await hold(X, false);
  await expect.poll(() => inBattle(page, 's.statsLayer.visible')).toBe(false);
  await push(LB);
  await expect.poll(() => inBattle(page, 's.enemyPanel.open')).toBe(true);
  await push(B);
  await expect.poll(() => inBattle(page, 's.enemyPanel.open')).toBe(false);
  await push(A);
  await expect.poll(() => inBattle(page, 's.menu')).toBe('fight');
  expect(errors).toEqual([]);
});
