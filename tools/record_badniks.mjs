// Neemt de aanvallen van badniks op (dev server aan), elk als los filmpje.
// Gebruik: node tools/record_badniks.mjs <outdir> [badnik[:move,move] ...]   (zonder namen: allemaal)
//   MISS=1 = laat ze missen; OLD=1 = de oude, algemene animaties (om te vergelijken); JOBS=3 = hoeveel tegelijk
//   -> <outdir>/<badnik>_<move>.mp4 en log.json met hoe lang elke aanval duurde en of hij netjes terug stond
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.argv[2]), want = process.argv.slice(3);
const miss = !!process.env.MISS, old = !!process.env.OLD, n = +(process.env.JOBS ?? 3);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const open = async (video) => {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, ...(video ? { recordVideo: { dir: outDir, size: { width: 960, height: 540 } } } : {}) });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__skipStartRelic = true; window.__noInputLock = true; localStorage.setItem('sonic-rogue-settings', JSON.stringify({ tips: 1, textSpeed: 2, talk: 0, music: 0, sfx: 0 })); });
  await page.goto('http://localhost:5173/?test');
  await page.waitForFunction(() => window.game?.scene.getScene('Title')?.sys.isActive(), null, { timeout: 90000 });
  return { ctx, page, errors };
};
const probe = await open(false);
const all = await probe.page.evaluate(async () => { const m = await import('/src/data/fighters.ts'); return Object.values(m.FIGHTERS).filter(d => d.atlas === 'badniks').map(d => [d.id, [...new Set([...d.moves, ...(d.trait === 'bomber' ? ['bombBlast'] : [])])]]); });
await probe.ctx.close();
const jobs = (want.length ? want.map(w => { const [id, mv] = w.split(':'); return [id, mv ? mv.split(',') : all.find(a => a[0] === id)[1]]; }) : all);
// (steeds een verse opname per paar badniks: in een lange opname lopen beeld en klok uit elkaar)
const log = [], queue = [...jobs];
await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, async () => { while (queue.length) {
  const { ctx, page, errors } = await open(true), segs = [];
  await page.evaluate(() => window.game.scene.getScene('Title').scene.start('Battle', { party: ['sonic', 'tails', 'amy'] }));
  const mark = code => page.evaluate(code => {
    let m = document.getElementById('merk');
    if (!m) { m = document.createElement('div'); m.id = 'merk'; m.style.cssText = 'position:fixed;left:0;bottom:0;height:20px;display:flex;z-index:99999'; document.body.append(m); }
    m.innerHTML = code ? [1, ...[0, 1, 2, 3, 4, 5].map(b => (code >> b) & 1)].map(v => `<i style="width:20px;height:20px;background:${v ? '#fff' : '#000'}"></i>`).join('') : '<i style="width:140px;height:20px;background:#000"></i>';
  }, code);
  const ready = async () => { for (let i = 0; i < 400; i++) {
    const m = await page.evaluate(() => window.game.scene.getScene('Battle')?.menu);
    if (m === 'command') return;
    if (m === 'choice') { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(120); await page.keyboard.press('z'); await page.waitForTimeout(300); }
    else { await page.waitForTimeout(100); if (i % 10 === 9) await page.keyboard.press('z'); }
  }
    await page.screenshot({ path: path.join(outDir, 'vast.png') });
    throw new Error(`geen actie-menu: ${await page.evaluate(() => { const s = window.game.scene.getScene('Battle'); return JSON.stringify({ menu: s?.menu, foe: s?.enemy?.def.id, actief: window.game.scene.getScenes(true).map(x => x.scene.key) }); })} ${errors.slice(0, 3)}`); };
  await ready();
  for (let job, k = 0; k < 4 && (job = queue.shift()); k++) {
    const [id, moves] = job;
    await page.evaluate(async id => { const s = window.game.scene.getScene('Battle'), { ZONES } = await import('/src/data/zones.ts');
      // in zijn eigen zone
      const zone = ZONES.find(z => z.enemies.includes(id))?.id ?? ZONES[0].id;
      s.zoneOrder = [zone, ...s.zoneOrder.filter(z => z !== zone)];
      s.forceRival = false; s.duoRoll = () => 1; s.forceFoe = id; s.wave = 3; s.menu = 'busy'; void s.startWave(); }, id);
    await page.waitForTimeout(600);
    await ready();
    await page.waitForTimeout(250);
    for (const mv of moves) {
      // blokjes onderin beeld (valt buiten de uitsnede): welke aanval dit is, zodat de knip altijd klopt
      const code = segs.length + 1;
      await mark(code);
      const r = await page.evaluate(async ([mv, miss, old]) => {
        const s = window.game.scene.getScene('Battle'), m = { ...window.MOVES[mv] };
        if (old) m.id = `oud_${mv}`;   // (onbekende move: dan speelt de oude, algemene animatie)
        const t = performance.now(); let hits = 0, at = 0;
        const strike = () => { hits++; at = Math.round(performance.now() - t); if (m.anim === 'charge' || miss) return; const c = s.center(s.hero); s.burst(c.x, c.y, 0xffffff, 10); s.impactFx(s.enemy, c.x, c.y, false, -1); s.knockback(s.hero, -1, false); void s.hitFlash(s.hero); s.hero.play(s.player.anim('hurt')); };
        await s.foeAttack(m, strike, miss);
        s.hero.play(s.player.anim('idle'));
        return { ms: Math.round(performance.now() - t), hits, at, dx: Math.round(s.foe.x - s.foeHome.x), dy: Math.round(s.foe.y - s.foeHome.y), ang: s.foe.angle, sc: +(s.foe.scaleX / s.enemy.def.scale).toFixed(2), al: s.foe.alpha, tex: s.foe.texture.key, hero: [Math.round(s.hero.x - s.heroHome.x), Math.round(s.hero.y - s.heroHome.y)] };
      }, [mv, miss, old]).catch(e => ({ error: String(e).slice(0, 200) }));
      await page.waitForTimeout(300);
      await mark(0);
      await page.waitForTimeout(120);
      segs.push(`${id}_${mv}`);
      log.push({ id, mv, ...r });
    }
  }
  const video = page.video();
  await ctx.close();
  const file = await video.path();
  execFileSync('python', [path.join(import.meta.dirname, 'badnik_videos.py'), 'cut', file, outDir, ...segs], { stdio: 'inherit' });
  fs.unlinkSync(file);
  if (errors.length) console.log('PAGEERROR', errors.slice(0, 5));
} }));
await browser.close();
fs.writeFileSync(path.join(outDir, 'log.json'), JSON.stringify(log, null, 1));
const bad = log.filter(l => l.error || l.hits !== 1 || l.dx || Math.abs(l.dy) > 5 || l.ang || Math.abs(l.sc - 1) > 0.02 || l.al !== 1 || l.tex !== 'badniks' || l.hero?.[0] || l.hero?.[1] || l.ms > 2600);
console.log(`${log.length} aanvallen; gemiddeld ${Math.round(log.reduce((q, l) => q + (l.ms ?? 0), 0) / log.length)} ms`);
for (const l of bad) console.log('KIJK', JSON.stringify(l));
