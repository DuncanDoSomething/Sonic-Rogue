// Neemt vijand-moves en KO's op in een echt gevecht (voor previews), met een label per stukje.
// Gebruik (dev server aan): node tools/record_foe_moves.mjs <naam> <foe:wave:move,move,...[:ko]> ...
//   bijv. node tools/record_foe_moves.mjs gemerl gemerl:10:gemerlPunch,gemerlBlast,gemerlWarp:ko
//   '@3' als move = 3 beurten waarin de vijand zelf kiest (zijn ritme); '!move' = jij raakt met die move
//   PARTY=tails,sonic,amy = wie er begint
//   -> .dashtmp/rec/<naam>.mp4 en .gif
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const name = process.argv[2];
const jobs = process.argv.slice(3).map(j => { const [foe, wave, moves, ko] = j.split(':'); return { foe, wave: +wave, moves: moves ? moves.split(',').filter(Boolean) : [], ko: ko === 'ko' }; });
const outDir = path.resolve('.dashtmp/rec');
const ffmpeg = 'C:/ffmpeg/bin/ffmpeg.exe';
const ffprobe = 'C:/ffmpeg/bin/ffprobe.exe';
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, recordVideo: { dir: outDir, size: { width: 960, height: 540 } } });
const page = await ctx.newPage();
await page.goto('http://localhost:5173/');
await page.waitForFunction(() => window.game?.scene.getScene('Title')?.sys.isActive(), null, { timeout: 30000 });
const menu = () => page.evaluate(() => window.game.scene.getScene('Battle')?.menu);
const toCommand = async () => { for (let i = 0; i < 300; i++) { const m = await menu(); if (m === 'command') return true;
  if (m === 'choice') { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(120); await page.keyboard.press('z'); await page.waitForTimeout(300); }
  else { await page.waitForTimeout(100); if (i % 10 === 9) await page.keyboard.press('z'); } } return false; };
await page.evaluate(p => window.game.scene.getScene('Title').scene.start('Battle', { party: p }), (process.env.PARTY ?? 'sonic,tails,amy').split(','));
await toCommand();
const segs = [];
for (const j of jobs) {
  await page.evaluate(([foe, wave]) => { const s = window.game.scene.getScene('Battle');
    s.party.forEach(f => { f.hp = f.maxHp; f.fainted = false; });
    s.forceRival = false; s.forceFoe = foe; s.wave = wave; s.menu = 'busy'; s.startWave(); }, [j.foe, j.wave]);
  await toCommand();
  await page.waitForTimeout(300);
  for (const mv of j.moves) {
    // '!glovePunch' = jij raakt met die move (de vijand kiest zelf); '!glovePunch+atk2' = eerst ATK +2 voor jezelf
    if (mv.startsWith('!')) {
      const [pm, buff] = mv.slice(1).split('+');
      const t0 = Date.now();
      const name = await page.evaluate(([pm, buff]) => { const s = window.game.scene.getScene('Battle');
        delete s.pickEnemyMove; s.enemy.hp = s.enemy.maxHp; s.player.hp = 9999; s.player.boost = 6; s.dodgeRoll = () => 1;
        if (buff) { const [k, n] = [buff.slice(0, 3), +buff.slice(3)]; s.player.stages[k] = n; s.setBox(s.pBox, s.player, false); }
        const m = s.pickEnemyMove(); s.pickEnemyMove = () => ({ ...m, accuracy: 1000 });
        s.runTurn({ ...window.MOVES[pm], accuracy: 1000 }); return window.MOVES[pm].name; }, [pm, buff]);
      await page.waitForTimeout(4200);
      segs.push({ t0, t1: Date.now(), label: `${j.foe}: jij gebruikt ${name}` });
      await toCommand();
      continue;
    }
    // '@3' = 3 gewone beurten: de vijand kiest zelf (zijn ritme), jij doet een zwakke aanval
    if (mv.startsWith('@')) {
      for (let k = 0; k < +mv.slice(1); k++) {
        const t0 = Date.now();
        const name = await page.evaluate(() => { const s = window.game.scene.getScene('Battle');
          delete s.pickEnemyMove; s.enemy.hp = s.enemy.maxHp; s.player.hp = 9999; s.dodgeRoll = () => 1;
          const m = s.pickEnemyMove(); s.pickEnemyMove = () => ({ ...m, accuracy: 1000 });
          s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0, priority: -5 }); return m.name; });
        await page.waitForTimeout(2700);
        segs.push({ t0, t1: Date.now(), label: `${j.foe} beurt ${k + 1}: ${name}` });
        await toCommand();
      }
      continue;
    }
    const t0 = Date.now();
    await page.evaluate(mv => { const s = window.game.scene.getScene('Battle');
      s.enemy.hp = s.enemy.maxHp; s.player.hp = 9999; s.dodgeRoll = () => 1;   // geen Sonic Speed-ontwijking in de opname
      s.pickEnemyMove = () => ({ ...window.MOVES[mv], accuracy: 1000 });
      s.runTurn({ ...window.MOVES.spinAttack, accuracy: 0, priority: -5 }); }, mv);
    await page.waitForTimeout(2600);
    segs.push({ t0, t1: Date.now(), label: `${j.foe}: ${await page.evaluate(mv => window.MOVES[mv].name, mv)}` });
    await toCommand();
  }
  if (j.ko) {
    const t0 = Date.now();
    await page.evaluate(() => { const s = window.game.scene.getScene('Battle');
      s.enemy.hp = 1; s.enemy.segments = 0; s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0 });
      s.runTurn({ ...window.MOVES.spinAttack, accuracy: 1000, power: 900, priority: 5 }); });
    // wachten tot hij echt weg is (crit-tekst, KO-animatie, explosie), dan nog even
    for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (!(await page.evaluate(() => window.game.scene.getScene('Battle').foe.visible))) break; }
    await page.waitForTimeout(700);
    segs.push({ t0, t1: Date.now(), label: `${j.foe}: KO` });
    await toCommand();   // rewards en de volgende wave doorklikken
  }
}
const video = page.video();
const tClose = Date.now();
await ctx.close(); await browser.close();
const raw = await video.path();
const dur = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw]).toString());
const vStart = tClose - dur * 1000;
const parts = [];
segs.forEach((s, i) => {
  const p = path.join(outDir, `_seg${i}.mp4`);
  const label = s.label.replace(/'/g, '').replace(/:/g, '\\:');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', ((s.t0 - vStart) / 1000).toFixed(2), '-i', raw, '-t', ((s.t1 - s.t0) / 1000).toFixed(2),
    '-vf', `drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${label}':x=12:y=500:fontsize=24:fontcolor=yellow:borderw=3:bordercolor=black`,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', p]);
  parts.push(p);
});
const list = path.join(outDir, '_list.txt');
fs.writeFileSync(list, parts.map(p => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
const mp4 = path.join(outDir, `${name}.mp4`), gif = path.join(outDir, `${name}.gif`);
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', mp4]);
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', mp4, '-vf', 'fps=20,scale=640:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none', gif]);
for (const p of [...parts, list, raw]) fs.rmSync(p);
console.log(name, segs.length, 'segments ->', mp4);
