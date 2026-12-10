// Neemt een team-move op (voor previews): opent de game headless in Chromium, start een duo-gevecht, vult de
// team-meter en speelt de team-move af. Playwright neemt het op; ffmpeg knipt de team-move eruit en maakt er een
// MP4 en een GIF van.
//
// Gebruik (met de dev server aan):  node tools/record_team_move.mjs <naam> [sonic,tails] [variant]
//   naam    -> .dashtmp/rec/<naam>.mp4 en .gif
//   variant -> komt in window.__teamVariant (zo kun je prototypes naast elkaar opnemen)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const name = process.argv[2] ?? 'teammove';
const pair = (process.argv[3] ?? 'sonic,tails').split(',');
const variant = process.argv[4] ?? '';
const url = process.env.GAME_URL ?? 'http://localhost:5173/';
const outDir = path.resolve('.dashtmp/rec');
const ffmpeg = process.env.FFMPEG ?? 'C:/ffmpeg/bin/ffmpeg.exe';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, recordVideo: { dir: outDir, size: { width: 960, height: 540 } } });
const page = await ctx.newPage();
await page.addInitScript(v => { window.__teamVariant = v; }, variant);
await page.goto(url);

const battle = (fn, arg) => page.evaluate(fn, arg);
const waitMenu = async (menu, ms = 40000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const m = await battle(() => { const s = window.game?.scene.getScene('Battle'); return s?.sys.isActive() ? s.menu : null; });
    if (m === menu) return;
    await page.waitForTimeout(150);
  }
  throw new Error(`menu ${menu} niet bereikt`);
};
const key = async k => { await page.keyboard.press(k); await page.waitForTimeout(160); };

// titel -> gevecht met dit team, dan een duo-wave (zelfde haakje als de e2e-test)
await page.waitForFunction(() => window.game?.scene.getScene('Title')?.sys.isActive(), null, { timeout: 30000 });
await battle(p => window.game.scene.getScene('Title').scene.start('Battle', { party: [...p, 'amy'].slice(0, 3) }), pair);
await waitMenu('command');
await battle(() => { const s = window.game.scene.getScene('Battle'); s.forceDuo = true; s.forceFoe = 'beetle'; s.wave = 3; s.menu = 'busy'; s.startWave(); });
await waitMenu('choice');
await key('ArrowDown'); await key('z');            // niet wisselen
await waitMenu('choice');
await key('z');                                      // de partner vecht mee
await waitMenu('command');
await page.waitForTimeout(600);
// vijanden vol, meter vol, en de team-move kiezen
await battle(() => { const s = window.game.scene.getScene('Battle'); s.foeSlots.forEach(x => { x.f.hp = x.f.maxHp; }); s.teamGauge = 12; s.updateGauge(); s.openCommand(0); });
await page.waitForTimeout(400);
const tStart = Date.now();
await key('ArrowDown'); await key('ArrowRight'); await key('z');
await page.waitForTimeout(800);
await waitMenu('command', 40000);
const tEnd = Date.now();
await page.waitForTimeout(500);
const video = page.video();
const tClose = Date.now();
await ctx.close();
await browser.close();

const raw = await video.path();
// de video begint later dan het script (laden van de pagina): reken terug vanaf het einde van de video
const ffprobe = ffmpeg.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1');
const dur = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw]).toString());
const videoStart = tClose - dur * 1000;
const from = Math.max(0, (tStart - videoStart) / 1000 - 0.4);
const len = (tEnd - tStart) / 1000 + 0.8;
const mp4 = path.join(outDir, `${name}.mp4`);
const gif = path.join(outDir, `${name}.gif`);
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', from.toFixed(2), '-i', raw, '-t', len.toFixed(2),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', from.toFixed(2), '-i', raw, '-t', len.toFixed(2),
  '-vf', 'fps=20,scale=640:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', gif]);
fs.rmSync(raw);
console.log(`${name}: ${len.toFixed(1)}s -> ${mp4}`);
