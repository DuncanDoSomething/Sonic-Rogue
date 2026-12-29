// ---------------------------------------------------------------------------
// Zet de wiki naast de game: op /wiki/ bij `npm run dev`, en in dist/wiki bij `npm run build` (dus ook op GitHub Pages).
// De pagina's worden gemaakt uit de data van de game zelf (site.ts), dus bij elke build kloppen de cijfers weer. Uitleg: docs/design/wiki.md.
// ---------------------------------------------------------------------------
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createServer } from 'vite';

const HERE = import.meta.dirname, IMG = join(HERE, 'img');
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', png: 'image/png' };
const read = file => readFileSync(join(HERE, file), 'utf8');
const pictures = () => readdirSync(IMG).filter(f => f.endsWith('.png'));

/** Alle bestanden van de wiki (behalve de plaatjes): adres -> inhoud. `site` = de module site.ts. */
export function allFiles(site) {
  const css = [site.spriteCss(), read('layout.css'), read('look.css')].join('\n'), js = read('wiki.js');
  // (een nieuwe versie = een nieuw adres voor elk bestand: zo krijgt niemand een oud plaatje bij een nieuwe pagina)
  const hash = createHash('sha1').update(css).update(js).update(JSON.stringify(site.searchRows()));
  for (const f of pictures()) hash.update(readFileSync(join(IMG, f)));
  const version = hash.digest('hex').slice(0, 8);
  return {
    version,
    files: { ...site.wikiFiles({ version }), 'style.css': css.replace(/url\((img\/[^)]+)\)/g, `url($1?v=${version})`), 'wiki.js': js },
    lost: site.lostHtml({ version }),
  };
}

/** De wiki naar een map schrijven (dist/wiki), en 404.html ernaast. */
function write(site, dist) {
  const { files, lost } = allFiles(site), out = join(dist, 'wiki');
  for (const [name, text] of Object.entries(files)) { mkdirSync(dirname(join(out, name)), { recursive: true }); writeFileSync(join(out, name), text); }
  mkdirSync(join(out, 'img'), { recursive: true });
  for (const f of pictures()) copyFileSync(join(IMG, f), join(out, 'img', f));
  writeFileSync(join(dist, '404.html'), lost);
  return Object.keys(files).filter(f => f.endsWith('.html')).length;
}

export function wiki() {
  let config;
  return {
    name: 'sonic-rogue-wiki',
    configResolved(c) { config = c; },

    // ---------------------------------------------------------------- npm run dev
    configureServer(server) {
      let from, built;
      server.middlewares.use(async (req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split(/[?#]/)[0]);
        if (path === '/wiki') { res.writeHead(302, { Location: '/wiki/' }); res.end(); return; }
        // (alleen pagina's en bestanden van de wiki zelf; /wiki/data.ts en zo zijn voor vite)
        const file = path.startsWith('/wiki/') ? path.slice(6) + (path.endsWith('/') ? 'index.html' : '') : undefined;
        if (file === undefined || file.endsWith('.ts')) { next(); return; }
        try {
          // (bij een wijziging in de data of een pagina is de module een nieuwe; de css en wiki.js lezen we elke keer opnieuw)
          const site = await server.ssrLoadModule('/wiki/site.ts'), page = file.endsWith('.html') || file === 'search.json';
          if (!page || site !== from) { built = allFiles(site); from = site; }
          const picture = /^img\/[\w-]+\.png$/.test(file) && existsSync(join(HERE, file)) ? readFileSync(join(HERE, file)) : undefined;
          const body = picture ?? built.files[file];
          res.writeHead(body === undefined ? 404 : 200, { 'Content-Type': `${TYPES[body === undefined ? 'html' : file.split('.').pop()]}; charset=utf-8`, 'Cache-Control': 'no-store' });
          res.end(body ?? built.lost.replaceAll('/Sonic-Rogue/wiki/', '/wiki/'));
        } catch (e) { server.ssrFixStacktrace(e); next(e); }
      });
    },

    // ---------------------------------------------------------------- npm run build
    async closeBundle() {
      if (config.command !== 'build' || config.mode === 'single') return;
      // (de data van de game is typescript: een vite-server zonder poort kan die lezen)
      const server = await createServer({ root: config.root, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: join(config.root, 'node_modules/.cache/wiki/build'), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null } });
      try {
        const n = write(await server.ssrLoadModule('/wiki/site.ts'), resolve(config.root, config.build.outDir));
        config.logger.info(`wiki: ${n} pagina's in ${config.build.outDir}/wiki`);
      } finally { await server.close(); }
    },
  };
}
