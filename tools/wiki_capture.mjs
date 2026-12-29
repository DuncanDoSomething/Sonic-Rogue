// Plaatjes voor de wiki die alleen de game zelf kan tekenen: de iconen van de relics, de zones en het logo van het startscherm.
//   node tools/wiki_capture.mjs          start zelf een server en een onzichtbare browser, en zet alles in node_modules/.cache/wiki
//   python tools/build_wiki_art.py       maakt daar (en van de sprites in src/assets) de plaatjes in wiki/img van
//   node tools/wiki_capture.mjs share    maakt met die plaatjes en de css van de wiki wiki/img/share.png: het plaatje bij een link (Discord en zo)
// Alle drie achter elkaar: npm run wiki:art. Opnieuw draaien na een nieuwe held, move, relic, badnik, boss of zone, of als een van die
// plaatjes verandert (docs/design/wiki.md).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const OUT = 'node_modules/.cache/wiki';
mkdirSync(`${OUT}/icon`, { recursive: true });
const save = (file, dataUrl) => writeFileSync(`${OUT}/${file}.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));

// (een eigen cache, dan zit hij de dev-server niet in de weg)
const server = await createServer({ cacheDir: `${OUT}/vite`, logLevel: 'error', clearScreen: false, server: { port: 5297, hmr: false } });
await server.listen();
const browser = await chromium.launch(), ROOT = server.resolvedUrls.local[0];
try { await (process.argv[2] === 'share' ? share() : capture()); } finally { await browser.close(); await server.close(); }

/** Het plaatje bij een link naar de wiki, 1200 x 630: de voorpagina, maar dan groot. */
async function share() {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${ROOT}wiki/`);
  await page.evaluate(() => {
    const title = document.querySelector('.start .title');
    title.querySelector('p').textContent = 'Heroes, moves, relics, zones and bosses';
    document.body.innerHTML = '<div class="start"><div class="sky"></div></div>';
    document.querySelector('.start').append(title);
  });
  await page.addStyleTag({ content: `.start { width: 1200px; height: 630px; min-height: 0; margin: 0; grid-template-columns: 1fr; border: 0; box-shadow: none } .start::after { content: ""; position: absolute; inset: auto 0 0; height: 20px; border-top: 4px solid #000; background: repeating-conic-gradient(#ffd23a 0 25%, #0a0a30 0 50%) 0 0/16px 16px }
.start .sky { background-size: 1280px auto } .start .title { padding: 0 0 24px } .start .big-logo { width: 836px; max-width: none } .start .board { width: fit-content; max-width: none; padding: 26px 80px 24px; margin-top: 22px } .start .board h1 { font-size: 36px } .start .board p { font-size: 29px; margin-top: 8px }` });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'wiki/img/share.png' });
  console.log('wiki/img/share.png');
}

/** Wat alleen de game zelf kan tekenen. */
async function capture() {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on('pageerror', e => { throw e; });
  await page.addInitScript(() => localStorage.setItem('sonic-rogue-settings', JSON.stringify({ musicVolume: 0, sfxVolume: 0, voiceVolume: 0 })));
  await page.goto(ROOT);
  await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys.isActive(), null, { timeout: 60000 });
  await page.waitForTimeout(600);

  // 1. de iconen van de relics, en een ring die draait
  const icons = await page.evaluate(async () => {
    const { RELICS } = await import('/src/data/relics.ts'), tex = window.game.textures, out = {};
    const grab = (key, frame) => {
      const f = tex.getFrame(key, frame), c = document.createElement('canvas');
      c.width = f.cutWidth; c.height = f.cutHeight;
      c.getContext('2d').drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
      out[key + (frame ? `__${frame}` : '')] = c.toDataURL();
    };
    // (de Shard is een getekende emerald: die maakt build_wiki_art.py zelf)
    for (const r of Object.values(RELICS)) if (tex.exists(r.icon[0])) grab(...r.icon);
    for (let i = 0; i < 4; i++) grab('ui', `ring_${i}`);
    return out;
  });
  for (const [name, url] of Object.entries(icons)) save(`icon/${name}`, url);

  // 2. de zones, op de helft: 1 pixel = 1 GBA-pixel. En welke badniks er wonen, voor het blad met badniks.
  const zones = await page.evaluate(async () => (await import('/src/data/zones.ts')).ZONES.map(z => ({ id: z.id, enemies: z.enemies })));
  writeFileSync(`${OUT}/zones.json`, JSON.stringify(zones));
  for (const id of [...zones.map(z => z.id), 'final']) {
    save(`zone_${id}`, await page.evaluate(async id => {
      const { BACKDROPS } = await import('/src/scenes/Backdrop.ts'), { backdropOf } = await import('/src/scenes/zoneCards.ts');
      const s = window.game.scene.getScene('Title'), W = 480, H = 128, built = BACKDROPS[backdropOf(id)].build(s, H * 2), c = built.container;
      for (const o of [...c.list]) {
        if (o.mask) { o.setVisible(false); continue; }
        if (o.type === 'TileSprite') { o.setSize(W * 2, o.height); continue; }
        // (een plaatje van een scherm breed: ernaast nog een keer, gespiegeld)
        if (o.displayWidth >= W) c.addAt(s.add.image(o.x + o.displayWidth, o.y, o.texture.key, o.frame.name).setOrigin(0).setScale(o.scaleX, o.scaleY).setFlipX(true).setAlpha(o.alpha), c.getIndex(o) + 1);
      }
      const shot = s.textures.addDynamicTexture(`wiki_${id}`, W, H);
      c.setScale(0.5); shot.draw(c, 0, 0); built.stop(); c.destroy();
      return await new Promise(done => shot.snapshot(img => done(img.src)));
    }, id));
  }

  // 3. het logo van het startscherm, met en zonder Sonic en Tails
  for (const [name, bare] of [['logo_heroes', false], ['logo', true]]) {
    save(name, await page.evaluate(async ([name, bare]) => {
      const s = window.game.scene.getScene('Title'), old = s.logo;
      s.buildLogo();
      const c = s.logo; s.logo = old;
      if (bare) c.list.filter(o => o.type === 'Image').forEach(o => o.setVisible(false));
      const shot = s.textures.addDynamicTexture(`wiki_${name}`, 480, 200);
      shot.draw(c, 240, 100); c.destroy();
      return await new Promise(done => shot.snapshot(img => done(img.src)));
    }, [name, bare]));
  }
  console.log(`${Object.keys(icons).length} iconen, ${zones.length + 1} zones en 2 logo's in ${OUT}`);
}
