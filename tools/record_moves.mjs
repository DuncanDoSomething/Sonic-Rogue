// Neemt nieuwe moves op in het echte spel (voor previews). Dev server aan, en dan:
//   node tools/record_moves.mjs <outdir> <hero> <moveId[:variant]>...      -> <outdir>/<moveId>.mp4
// vijand: FOE=<id> ervoor zetten (standaard octo)
// variant: boosted (Bounce Attack na een dodge), chain4 (Homing Chain met 4 klappen), raised (doelwit of Sonic met verhoogde stats),
//          super (eerst in de Super Sonic-vorm), x4 (vier keer achter elkaar); en idle:<animatie> voor stilstaan als Super Sonic
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [out, hero, ...moves] = process.argv.slice(2);
const ffmpeg = process.env.FFMPEG ?? 'C:/ffmpeg/bin/ffmpeg.exe', ffprobe = ffmpeg.replace('ffmpeg.exe', 'ffprobe.exe');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const spec of moves) {
  const [id, variant = ''] = spec.split(':');
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', id, e.message));
  await page.addInitScript(() => { window.__skipStartRelic = true; window.__noInputLock = true; localStorage.setItem('sonic-rogue-settings', JSON.stringify({ textSpeed: 3, battleSpeed: 0, musicVolume: 0, sfxVolume: 0, battleStyle: 1, tips: 1, talk: 1 })); });
  await page.goto(process.env.GAME_URL ?? 'http://localhost:5173/');
  await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys.isActive(), null, { timeout: 90000 });
  await page.evaluate(h => window.game.scene.getScene('Title').scene.start('Battle', { party: [h, h === 'knuckles' ? 'sonic' : 'knuckles', h === 'amy' ? 'sonic' : 'amy'] }), hero);
  const menu = m => page.waitForFunction(m => window.game.scene.getScene('Battle')?.menu === m, m, { timeout: 60000 });
  await menu('command');
  await page.evaluate(foe => { const s = window.game.scene.getScene('Battle'); s.forceFoe = foe; s.duoRoll = () => 1; s.wave = 12; s.menu = 'busy'; s.startWave(); }, process.env.FOE ?? 'octo');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 60; i++) { const m = await page.evaluate(() => window.game.scene.getScene('Battle').menu); if (m === 'command') break; if (m === 'choice') await page.keyboard.press('x'); await page.waitForTimeout(250); }
  await page.waitForTimeout(500);
  await page.evaluate(async ([id, variant]) => {
    const s = window.game.scene.getScene('Battle'), { ALTS } = await import('/src/data/moveAlts.ts');
    const f = s.player; f.level = 40; f.hp = f.maxHp; f.boost = 6;
    if (ALTS[id]) f.swaps[ALTS[id].of] = id;
    s.enemy.level = 60; s.enemy.hp = s.enemy.maxHp; s.enemy.traits = []; s.setBox(s.pBox, f, false); s.setBox(s.eBox, s.enemy, false);
    s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 0, priority: -9 });
    if (variant === 'boosted') f.dodged = true;
    if (variant === 'raised') { f.stages.spd = 2; f.stages.atk = 1; s.enemy.stages.atk = 2; s.enemy.stages.def = 1; s.setBox(s.eBox, s.enemy, false); s.setBox(s.pBox, f, false); }
    if (/^super\d?$/.test(variant)) { const sh = f.def.id === 'shadow'; f.enterForm(sh ? 'superShadow' : 'superSonic'); f.stages[sh ? 'atk' : 'spd'] = 2; f.formTurns = Number(variant.slice(5)) || 3; s.hero.play(f.anim('idle')); s.setBox(s.pBox, f, false); }
    if (variant === 'chain4') { const r = Math.random; window.__chain = true; s.multiAttack = new Proxy(s.multiAttack, { apply(t, self, a) { Math.random = () => 0.01; const p = Reflect.apply(t, self, a); Math.random = r; return p; } }); }
    // het canvas zelf opnemen (scherpe pixels, precies vanaf het begin van de move)
    const rec = new MediaRecorder(window.game.canvas.captureStream(50), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 24e6 }), parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    rec.onstop = () => { const r = new FileReader(); r.onload = () => { window.__video = r.result.split(',')[1]; }; r.readAsDataURL(new Blob(parts)); };
    let ended = false;
    const end = ms => { if (!ended) { ended = true; setTimeout(() => rec.stop(), ms); } };
    const mv = window.MOVES[id], pivots = !!mv?.pivot && !!(mv.baton || (mv.stealRaises && variant === 'raised'));
    const act = s.act.bind(s); s.act = async (...x) => { const me = x[0] === f; if (me && rec.state === 'inactive') rec.start(); await act(...x); if (me && !pivots && !mv.guard) end(mv.form ? 1200 : mv.shock ? 2600 : mv.pivot ? 900 : 500); };
    const bp = s.batonPass.bind(s); s.batonPass = async (...x) => { await bp(...x); end(700); };
    // idle:<animatie>  = 4,5 s stilstaan als Super Sonic met deze animatie;  <move>:x4 = vier keer achter elkaar
    if (id === 'idle') { f.enterForm(f.def.id === 'shadow' ? 'superShadow' : 'superSonic'); s.hero.play(variant); s.setBox(s.pBox, f, false); setTimeout(() => { rec.start(); end(4300); }, 500); return; }
    // guard-moves: de vijand valt meteen aan, zodat je het blokken en terugslaan ziet
    if (mv?.guard) s.pickEnemyMove = () => ({ ...window.MOVES.bodyCheck, accuracy: 1000, priority: -9 });
    if (mv?.guard) { const rt = s.runTurn.bind(s); setTimeout(async () => { rec.start(); void rt(mv); for (let i = 0; i < 400 && s.menu !== 'command'; i++) await new Promise(r => setTimeout(r, 50)); end(300); }, 400); return; }
    if (id === 'maximumHeat' || id === 'sharedHeat') { f.stages.atk = 3; const go = window.MOVES[mv.windup]; setTimeout(async () => { rec.start(); s.menu = 'busy'; s.cmdLayer.setVisible(false); await act(f, s.enemy, mv); await act(f, s.enemy, go); end(500); }, 400); return; }
    if (id === 'instantHeat') f.stages.atk = 4;
    if (id === 'cheeseMissile' && variant === 'raised') f.healCount = 10;
    // formend = terugveranderen uit de Super-vorm
    if (id === 'formend') { const sh = f.def.id === 'shadow'; f.enterForm(sh ? 'superShadow' : 'superSonic'); f.formTurns = 1; s.hero.play(f.anim('idle')); s.setBox(s.pBox, f, false); s.menu = 'busy'; s.cmdLayer.setVisible(false); setTimeout(async () => { rec.start(); await new Promise(r => setTimeout(r, 900)); await s.tickForm(f); end(900); }, 400); return; }
    // ko = neergaan (ko:form = in de Super-vorm)
    if (id === 'ko') { if (variant === 'form') { f.enterForm(f.def.id === 'shadow' ? 'superShadow' : 'superSonic'); s.hero.play(f.anim('idle')); } s.setBox(s.pBox, f, false); s.menu = 'busy'; s.cmdLayer.setVisible(false); setTimeout(async () => { rec.start(); await new Promise(r => setTimeout(r, 500)); await act(s.enemy, f, { ...window.MOVES.bodyCheck, power: 999, accuracy: 1000, sure: true }); await s.goDown(f, s.hero); end(900); }, 400); return; }
    // <move>:swap = de move, en daarna wisselen naar de eerste teamgenoot;  <move>:hurt = het team begint met halve HP
    if (variant === 'swap') { setTimeout(async () => { rec.start(); s.menu = 'busy'; s.cmdLayer.setVisible(false); await act(f, s.enemy, window.MOVES[id]); await s.switchTo(s.party[1]); end(700); }, 400); return; }
    if (variant === 'hurt') { for (const m of s.party) m.hp = Math.ceil(m.maxHp * 0.5); s.setBox(s.pBox, f, false); }
    if (variant === 'x4') { setTimeout(async () => { rec.start(); s.menu = 'busy'; s.cmdLayer.setVisible(false); for (let i = 0; i < 4; i++) { await act(f, s.enemy, window.MOVES[id]); } end(200); }, 400); return; }
    setTimeout(() => s.runTurn(window.MOVES[id]), 400);
  }, [id, variant]);
  for (let i = 0; i < 150 && !(await page.evaluate(() => !!window.__video)); i++) { await page.waitForTimeout(200); if (await page.evaluate(() => window.game.scene.getScene('Battle').menu === 'choice')) await page.keyboard.press('z'); }
  const name = `${id}${variant ? '_' + variant : ''}`, raw = path.join(out, `${name}.webm`);
  fs.writeFileSync(raw, Buffer.from(await page.evaluate(() => window.__video), 'base64'));
  await ctx.close();
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', raw, '-an', '-r', '50', '-vf', 'scale=960:540:flags=neighbor', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv444p', path.join(out, `${name}.mp4`)]);
  fs.unlinkSync(raw);
  console.log(name, execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(out, `${name}.mp4`)]).toString().trim());
}
await browser.close();
