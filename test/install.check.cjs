// Run: npm run build && npm run check:install
// Home-screen install at phone sizes, served under /park.ai/ exactly like GitHub Pages, in headless Chromium:
//  - manifest, icons (incl. maskable), apple-touch-icon and iOS tags are served and valid
//  - the service worker saves the shell on the first visit, so the app (and ?report links) open offline
//  - Android: a beforeinstallprompt shows our button, and the button calls the browser's prompt
//  - iPhone: the Share > Add to Home Screen tip shows once, then never again
//  - the worker removes only its own old caches; another app's cache on the same origin survives
//  - the page and install.html fit the phone width; axe (WCAG 2.0/2.1 A and AA tags) finds nothing serious or critical
//    on the first screen and install.html at every size, and on every screen and dialog at iPhone 15
// Chromium stands in for Safari here (iPhone user agent and size); Kell still checks one real iPhone (OPEN-FOR-KELL.md).
const { chromium, devices } = require('playwright'), { AxeBuilder } = require('@axe-core/playwright');
const path = require('node:path'), fs = require('node:fs'), http = require('node:http'), zlib = require('node:zlib'), assert = require('node:assert/strict');
const dist = path.join(__dirname, '../dist'), out = path.join(__dirname, '../screenshots'); fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const PHONES = [['iPhone SE', 'ios'], ['iPhone 15', 'ios'], ['iPhone 15 Pro Max', 'ios'], ['Pixel 7', 'android'], ['Galaxy S9+', 'android']];

function serve() { // GitHub Pages layout: the site lives under /park.ai/
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    if (!p.startsWith('/park.ai/')) { res.writeHead(404); return res.end(); }
    const f = path.join(dist, path.normalize(p.slice(9) || 'index.html'));
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    const body = fs.readFileSync(f), gz = /\.(html|js|mjs|json|webmanifest)$/.test(f);
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', ...(gz ? { 'content-encoding': 'gzip' } : {}) });
    res.end(gz ? zlib.gzipSync(body) : body); // Pages compresses text, so the download size here matches the live site
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}
async function axe(page, label) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const bad = r.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  for (const v of r.violations) console.log(`  axe ${label}: ${v.impact} ${v.id} (${v.nodes.length}) ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`);
  assert.deepEqual(bad.map(v => v.id), [], `${label}: serious accessibility problems`);
}
// Against the screen, not innerWidth: with mobile emulation the layout viewport grows to fit wide content.
const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - screen.width);

(async () => {
  const server = await serve(), site = `http://127.0.0.1:${server.address().port}/park.ai/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = [];
  for (const [name, os] of PHONES) {
    const ctx = await browser.newContext({ ...devices[name], serviceWorkers: 'allow' }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    // Other projects share the kell-enow.github.io origin: their caches must survive Park.AI's worker (Codex review #1).
    await p.goto(new URL('/sibling-app/', site).href);
    await p.evaluate(() => Promise.all(['sibling-offline', 'west-deck-v1', 'park-ai-v1'].map(k => caches.open(k).then(c => c.put('/sibling-app/x', new Response('x'))))));
    let bytes = 0, counting = true; // compressed bytes of the first visit only: the page plus what the worker saves for offline
    ctx.on('requestfinished', async r => { if (!counting) return; try { const s = await r.sizes(); bytes += s.responseBodySize + s.responseHeadersSize; } catch (e) {} });
    // A typical phone connection in a parking deck: 4G at about 1.6 Mbit/s down with 150 ms round trips
    const cdp = await ctx.newCDPSession(p); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    const t0 = Date.now();
    await p.goto(site); await p.waitForFunction(() => /open|full|Not enough|No bay/i.test(document.getElementById('verdict').textContent));
    const loadMs = Date.now() - t0;
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

    // Manifest, icons and iOS tags
    const head = await p.evaluate(() => ({ manifest: document.querySelector('link[rel=manifest]').href, apple: document.querySelector('link[rel=apple-touch-icon]').href,
      capable: document.querySelector('meta[name=apple-mobile-web-app-capable]')?.content, bar: document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]')?.content,
      title: document.querySelector('meta[name=apple-mobile-web-app-title]')?.content, viewport: document.querySelector('meta[name=viewport]').content }));
    assert.equal(head.manifest, site + 'manifest.webmanifest');
    const man = await (await p.request.get(head.manifest)).json();
    assert.equal(man.display, 'standalone'); assert.equal(new URL(man.start_url, head.manifest).href, site); assert.equal(new URL(man.scope, head.manifest).href, site);
    assert.ok(man.icons.some(i => i.sizes === '192x192') && man.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'), 'manifest needs 192, 512 and a maskable icon');
    for (const i of man.icons) assert.equal((await p.request.get(new URL(i.src, head.manifest).href)).status(), 200, i.src);
    assert.equal((await p.request.get(head.apple)).status(), 200, 'apple-touch-icon');
    assert.deepEqual([head.capable, head.bar, head.title], ['yes', 'black', 'Park.AI']);

    // Layout, install tip, accessibility
    assert.ok(await overflow(p) <= 0, `${name}: page scrolls sideways`);
    if (os === 'ios') {
      assert.ok(await p.isVisible('#installBar'), `${name}: iPhone install tip not shown`);
      assert.match(await p.textContent('#installText'), /Share.*Add to Home Screen/);
    } else {
      assert.ok(!(await p.isVisible('#installBar')), `${name}: install bar shown before the browser offered install`);
      await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
      assert.ok(await p.isVisible('#installBtn'), `${name}: Android install button not shown`);
    }
    await p.screenshot({ path: `${out}/install-${name.replace(/\W+/g, '-')}.png` });
    assert.ok(await overflow(p) <= 0, `${name}: install bar makes the page scroll sideways`);
    await axe(p, `${name} app`);
    if (os === 'android') { await p.click('#installBtn'); assert.ok(await p.evaluate(() => window.__prompted), 'button did not call prompt()'); assert.ok(!(await p.isVisible('#installBar')), 'bar stays after install'); }

    // Offline shell: the first visit is enough
    assert.ok(await p.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active)), 'service worker did not activate');
    await p.waitForFunction(async () => { const k = await caches.keys(); return k.includes('park-ai-v2') && !k.includes('west-deck-v1') && !k.includes('park-ai-v1'); }, null, { timeout: 15000 });
    counting = false; const firstVisitKB = (bytes / 1024).toFixed(0);
    assert.ok((await p.evaluate(() => caches.keys())).includes('sibling-offline'), `${name}: the worker deleted another app's cache`);
    await p.reload(); // second load: iPhone tip is gone for good
    if (os === 'ios') assert.ok(!(await p.isVisible('#installBar')), `${name}: iPhone tip shown twice`);
    await ctx.setOffline(true);
    for (const u of [site, site + '?report=parked', site + 'install.html']) {
      await p.goto(u); assert.match(await p.title(), /Park\.AI/, `offline: ${u} did not open`);
      if (u.includes('install')) assert.equal(await p.textContent('h1'), 'Add Park.AI to your home screen', 'offline: install.html showed the wrong page');
      if (u.includes('report')) assert.equal(await p.getAttribute('#reportTab', 'aria-selected'), 'true', 'offline ?report link did not open the Report screen');
    }
    await ctx.setOffline(false);

    // Install help page
    await p.goto(site + 'install.html');
    assert.ok(await overflow(p) <= 0, `${name}: install.html scrolls sideways`);
    await p.screenshot({ path: `${out}/install-help-${name.replace(/\W+/g, '-')}.png`, fullPage: true });
    await axe(p, `${name} install.html`);
    if (name === 'iPhone 15') { // every screen and dialog of the app, not just the first one
      await p.goto(site);
      for (const v of ['student', 'deck', 'levels', 'report', 'staff', 'about']) {
        await p.evaluate(v => { setView(v); if (v === 'about') document.querySelectorAll('details').forEach(d => { d.open = true; }); }, v); await p.waitForTimeout(300);
        await axe(p, `${name} ${v} screen`);
      }
      await p.evaluate(() => openAsk()); await axe(p, `${name} Ask`); await p.evaluate(() => closeAsk());
      await p.evaluate(() => openReview()); await axe(p, `${name} review`); await p.evaluate(() => closeReview()); // opened only: nothing is sent
    }
    assert.deepEqual(errors, [], `${name}: page errors`);
    results.push(`${name} (${os}, ${devices[name].viewport.width}x${devices[name].viewport.height}): ok · verdict on screen after ${(loadMs / 1000).toFixed(1)} s on slow 4G, ${firstVisitKB} KB first visit incl. offline shell`);
    await ctx.close();
  }
  await browser.close(); server.close();
  for (const r of results) console.log(r);
  console.log('Install check passed. Screenshots in screenshots/install-*.png');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
