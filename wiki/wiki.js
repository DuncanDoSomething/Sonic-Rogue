// ---------------------------------------------------------------------------
// Wat de wiki doet als je klikt: het menu op een telefoon, spoilers, tabs, filters, het level-schuifje en zoeken.
// Gewoon javascript voor de browser (geen bundel): plugin.mjs zet dit bestand zo op de site. Zonder javascript is alles ook te lezen,
// alleen een spoiler blijft dan dicht.
// ---------------------------------------------------------------------------
(() => {
  const page = document.documentElement, { root, v } = page.dataset;
  const $ = (q, from = document) => from.querySelector(q), $$ = (q, from = document) => [...from.querySelectorAll(q)];

  // ---------------------------------------------------------------- spoilers: wat wil deze bezoeker zien?
  const SECRETS = ['shadow', 'silver', 'final'], KEY = 'sonicrogue_wiki_spoilers';
  let shown = new Set();
  function readSecrets() {
    try { shown = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* geen opslag: dan vraagt hij het op elke pagina */ }
    showSecrets();
  }
  function saveSecrets() {
    try { localStorage.setItem(KEY, JSON.stringify([...shown])); } catch { /* dan alleen op deze pagina */ }
    showSecrets();
  }
  const hiddenTitle = document.title;
  function showSecrets() {
    for (const s of SECRETS) page.classList.toggle(`show-${s}`, shown.has(s));
    $('[data-hide]').hidden = !shown.size;
    // (de titel van een geheime pagina verklapt pas iets als je hem opent)
    const { secret, title } = document.body.dataset;
    if (secret) document.title = shown.has(secret) ? `${title} - Sonic Rogue Wiki` : hiddenTitle;
    $$('.filter').forEach(filter);
  }
  $('[data-hide]').addEventListener('click', () => { shown.clear(); saveSecrets(); menu(false); scrollTo(0, 0); });
  $$('[data-show]').forEach(b => b.addEventListener('click', () => {
    ($('.always').checked ? SECRETS : [b.dataset.show]).forEach(s => shown.add(s));
    saveSecrets(); openHash(); scrollTo(0, 0);
  }));
  // "Go back": naar de vorige pagina van de wiki, of anders naar de lijst waar deze pagina bij hoort
  $$('[data-back]').forEach(b => b.addEventListener('click', () => {
    const home = new URL(root, location.href).href;
    if (document.referrer.startsWith(home) && document.referrer !== location.href && history.length > 1) history.back();
    else location.href = $('.side nav a.active')?.href ?? home;
  }));

  // ---------------------------------------------------------------- het menu op een telefoon
  const burger = $('.burger'), scrim = $('.scrim');
  function menu(open) { page.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); scrim.hidden = !open; }
  burger.addEventListener('click', () => menu(!page.classList.contains('menu-open')));
  scrim.addEventListener('click', () => menu(false));

  // ---------------------------------------------------------------- tabs, met hun naam in het adres (#tips)
  const tabs = $$('.tabs button');
  function openTab(tab) {
    for (const t of tabs) {
      const on = t === tab;
      t.classList.toggle('active', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).classList.toggle('active', on);
    }
  }
  /** Het adres kan een tab zijn, of iets dat in een tab staat (een move). */
  function openHash() {
    const to = document.getElementById(decodeURIComponent(location.hash.slice(1))), panel = to?.closest('.tab');
    if (!panel) return;
    openTab(tabs.find(t => t.getAttribute('aria-controls') === panel.id));
    to.scrollIntoView();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { openTab(t); history.replaceState(null, '', `#${t.getAttribute('aria-controls')}`); });
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: tabs.length - 1 }[e.key];
      if (!step) return;
      const next = tabs[(i + step) % tabs.length];
      next.focus(); next.click();
    });
  });
  if (tabs.length) openTab(tabs[0]);
  addEventListener('hashchange', openHash);

  // ---------------------------------------------------------------- filters
  /** Van iets geheims staan er twee kaartjes: tellen doet alleen het kaartje dat je nu kunt zien. */
  const canSee = card => !SECRETS.some(s => card.classList.contains(`${shown.has(s) ? 'shut' : 'open'}-${s}`));
  function filter(bar) {
    const list = $(`[data-list="${bar.dataset.filter}"]`), words = $('[data-find]', bar).value.trim().toLowerCase();
    const picked = $$('.group', bar).map(g => [g.dataset.group, $('.active', g).dataset.is]);
    let n = 0;
    for (const card of list.children) {
      const d = card.dataset, fits = (!words || d.name.includes(words)) && picked.every(([key, is]) => is === '*' || (d[key] ?? '').split(' ').includes(is));
      card.hidden = !fits;
      if (fits && canSee(card)) n++;
    }
    $(`[data-count="${bar.dataset.filter}"]`).textContent = n;
    list.nextElementSibling.hidden = n > 0;                                      // "No relic found."
  }
  for (const bar of $$('.filter')) {
    $('[data-find]', bar).addEventListener('input', () => filter(bar));
    $$('.group button', bar).forEach(b => b.addEventListener('click', () => {
      $$('button', b.parentNode).forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
      filter(bar);
    }));
  }

  // ---------------------------------------------------------------- de stats van een held op elk level
  for (const box of $$('[data-stats]')) {
    const { max, at } = JSON.parse(box.dataset.stats), slider = $('input', box);
    const set = () => {
      $('.level b', box).textContent = slider.value;
      slider.style.setProperty('--fill', `${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%`);
      $$('.stat-box', box).forEach((s, i) => { const n = at[slider.value][i]; $('b', s).textContent = n; $('.bar i', s).style.width = `${(n / max[i]) * 100}%`; });
    };
    slider.addEventListener('input', set);
    addEventListener('pageshow', set);                                           // (terug naar deze pagina: de browser onthoudt het schuifje)
  }

  // ---------------------------------------------------------------- zoeken door de hele wiki
  const search = $('#q'), hits = $('.hits');
  let rows = [], loading, at = -1;
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  /** De lijst komt pas als je gaat zoeken. */
  const load = () => (loading ??= fetch(`${root}search.json?v=${v}`).then(r => r.json()).then(r => { rows = r; }).catch(() => { loading = undefined; }));
  function look() {
    const word = search.value.trim().toLowerCase();
    at = -1;
    if (!word) { hits.hidden = true; return; }
    const starts = r => r[0].toLowerCase().startsWith(word);
    const found = rows.filter(r => (!r[3] || shown.has(r[3])) && r[0].toLowerCase().includes(word)).sort((a, b) => starts(b) - starts(a)).slice(0, 8);
    hits.innerHTML = found.map(([name, what, to, , pic]) => `<a href="${root}${to}"><span class="nav-icon">${pic}</span><span>${esc(name)}</span><small>${esc(what)}</small></a>`).join('') || '<p>Nothing found.</p>';
    hits.hidden = false;
  }
  search.addEventListener('input', async () => { await load(); look(); });
  search.addEventListener('focus', async () => { await load(); look(); });
  search.addEventListener('keydown', e => {
    const links = $$('a', hits);
    if (e.key === 'Escape') { search.value = ''; look(); }
    else if (e.key === 'Enter' && links.length) { e.preventDefault(); links[Math.max(0, at)].click(); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && links.length) {
      e.preventDefault();
      at = (at + (e.key === 'ArrowDown' ? 1 : links.length - (at < 0 ? 0 : 1))) % links.length;
      links.forEach((a, i) => a.classList.toggle('active', i === at));
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.search-all') || e.target.closest('.hits a')) hits.hidden = true; });

  // ---------------------------------------------------------------- aan de slag (en opnieuw als je terugkomt op deze pagina, of er in een ander tabblad iets verandert)
  readSecrets();
  openHash();
  addEventListener('pageshow', readSecrets);
  addEventListener('storage', e => { if (e.key === KEY) readSecrets(); });
})();
