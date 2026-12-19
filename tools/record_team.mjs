// Neemt team moves op (het canvas zelf, dus scherpe pixels): opent een duo battle met dit paar, vult de meter en speelt de team move af.
// Gebruik (dev server aan): node tools/record_team.mjs <uitmap> <a+b> [<a+b> ...]     env SKIP=<ms>: na zoveel ms op Z drukken; SOLO=1: in een solo-gevecht (FOE=<id>, WAVE=<n>);
// AUDIO=1: met de geluiden en kreten erbij (de muziek niet)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [out, ...pairs] = process.argv.slice(2), ffmpeg = process.env.FFMPEG ?? 'C:/ffmpeg/bin/ffmpeg.exe';
fs.mkdirSync(out, { recursive: true });
const audioOn = !!process.env.AUDIO;
const browser = await chromium.launch({ args: audioOn ? ['--autoplay-policy=no-user-gesture-required'] : [] });
for (const pair of pairs) {
  const [a, b] = pair.split('+'), page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => console.log('PAGEERROR', pair, e.message));
  await page.addInitScript(on => { window.__skipStartRelic = true; window.__noInputLock = true; localStorage.setItem('sonic-rogue-settings', JSON.stringify({ textSpeed: 2, battleSpeed: 0, musicVolume: 0, sfxVolume: on ? 8 : 0, voiceVolume: on ? 8 : 0, battleStyle: 1, tips: 1, talk: 1 })); }, audioOn);
  await page.goto('http://localhost:5173/');
  await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys.isActive(), null, { timeout: 90000 });
  const third = ['tails', 'amy', 'cream', 'knuckles'].find(x => x !== a && x !== b);
  await page.evaluate(p => window.game.scene.getScene('Title').scene.start('Battle', { party: p }), [a, b, third]);
  await page.waitForFunction(() => window.game.scene.getScene('Battle')?.menu === 'command', null, { timeout: 40000 });
  const solo = !!process.env.SOLO;
  await page.evaluate(([solo, foe, wave]) => { const s = window.game.scene.getScene('Battle'); s.forceDuo = !solo; if (solo) s.duoRoll = () => 1; if (foe) s.forceFoe = foe; s.wave = wave; s.menu = 'busy'; s.startWave(); }, [solo, process.env.FOE, Number(process.env.WAVE ?? 12)]);
  for (let i = 0; i < 160; i++) { await page.waitForTimeout(250); const m = await page.evaluate(() => window.game.scene.getScene('Battle').menu); if (m === 'command' && i > 8) break; if (m === 'choice' || (solo && i > 4)) await page.keyboard.press('z'); }
  const info = await page.evaluate(async ([skip, solo, pair, withAudio]) => {
    const s = window.game.scene.getScene('Battle');
    const mate = solo && s.party.find(f => f !== s.player && pair.includes(f.def.id));
    if (solo) { s.player.level = 40; s.enemy.level = 70; s.enemy.traits = []; s.enemy.hp = s.enemy.maxHp; s.player.hp = Math.ceil(s.player.maxHp * 0.6); s.setBox(s.pBox, s.player, false); s.setBox(s.eBox, s.enemy, false); }
    for (const x of s.heroSlots) { x.f.level = 40; x.f.hp = Math.ceil(x.f.maxHp * 0.6); s.setBox(x.box, x.f, false); }
    for (const x of s.foeSlots) { x.f.level = 70; x.f.traits = []; x.f.hp = x.f.maxHp; s.setBox(x.box, x.f, false); }
    s.teamGauge = 12; s.updateGauge();
    const { teamMoveFor } = await import('/src/data/duo.ts'), tm = solo ? teamMoveFor(s.player.def.id, mate.def.id) : teamMoveFor(s.heroSlots[0].f.def.id, s.heroSlots[1].f.def.id);
    // (met AUDIO: de uitgang van alle geluiden gaat ook naar de opname)
    let stream = window.game.canvas.captureStream(50);
    if (withAudio) { const sm = window.game.sound, dest = sm.context.createMediaStreamDestination(); await sm.context.resume(); sm.masterVolumeNode.connect(dest); stream = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()]); }
    const rec = new MediaRecorder(stream, { mimeType: withAudio ? 'video/webm;codecs=vp9,opus' : 'video/webm;codecs=vp9', videoBitsPerSecond: 24e6 }), parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    rec.onstop = () => { const r = new FileReader(); r.onload = () => { window.__video = r.result.split(',')[1]; }; r.readAsDataURL(new Blob(parts)); };
    const home = s.heroSlots.map(x => [x.spr.x, x.spr.y]), foe = s.foeSlots.map(x => [x.spr.x, x.f.hp]), n = s.children.list.length, t0 = performance.now();
    s.menu = 'busy'; s.cmdLayer.setVisible(false); rec.start(); await new Promise(r => setTimeout(r, 250));
    if (skip) setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', keyCode: 90 })), skip);
    if (solo) await s.doSoloTeamMove(tm, mate); else await s.doTeamMoveGame(tm, 0);
    const ms = Math.round(performance.now() - t0); await new Promise(r => setTimeout(r, 500)); rec.stop();
    return `${tm.name} ${ms}ms  terug: ${s.heroSlots.map((x, i) => `${Math.round(x.spr.x - home[i][0])},${Math.round(x.spr.y - home[i][1])},${x.spr.visible ? 'ok' : 'WEG'},${x.spr.alpha}`).join(' ')}  schade: ${s.foeSlots.map((x, i) => foe[i][1] - x.f.hp).join('/')} vijand ${s.foeSlots.map((x, i) => Math.round(x.spr.x - foe[i][0])).join('/')}  objecten +${s.children.list.length - n}  snelheid ${s.tweens.timeScale}/${s.time.timeScale}`;
  }, [Number(process.env.SKIP ?? 0), solo, [a, b], audioOn]);
  await page.waitForFunction(() => window.__video, null, { timeout: 30000 });
  const name = `${out}/${a}_${b}${process.env.SKIP ? '_skip' : ''}${solo ? '_solo' : ''}`;
  fs.writeFileSync(`${name}.webm`, Buffer.from(await page.evaluate(() => window.__video), 'base64'));
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', `${name}.webm`, ...(audioOn ? ['-c:a', 'aac', '-b:a', '160k'] : ['-an']), '-r', '50', '-vf', 'scale=960:540:flags=neighbor', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', audioOn ? 'yuv420p' : 'yuv444p', `${name}.mp4`]);
  fs.unlinkSync(`${name}.webm`);
  await page.close();
  console.log(pair, info);
}
await browser.close();
