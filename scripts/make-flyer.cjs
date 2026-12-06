// Makes the QR codes and the printable student flyer, then proves every QR code decodes to its exact address.
//   node scripts/make-flyer.cjs     (needs Playwright's Chromium: PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install chromium)
// Writes: public/qr-*.png and submission/qr-*.png (the app's QR images), flyer/park-ai-flyer.pdf (US Letter),
// flyer/park-ai-flyer.png (the same page at 150 dpi) and flyer/qr-check.txt (what each code decodes to).
// Claim rules for the flyer: "could" for anything unproven; no KSU logos, marks, partnership or endorsement; no live
// accuracy, time-saved or staff-adoption claims; no staff names.
const QRCode = require('qrcode'), jsQR = require('jsqr'), { PNG } = require('pngjs'), { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..'), SITE = 'https://kell-enow.github.io/park.ai/';
const CODES = { 'qr-app.png': SITE, 'qr-try.png': SITE + '?try', 'qr-survey.png': SITE + 'field.html?survey' };
const decode = buf => { const p = PNG.sync.read(buf); return (jsQR(new Uint8ClampedArray(p.data), p.width, p.height) || {}).data; };
const P = 'M10 25V7h7.2a5.9 5.9 0 0 1 0 11.8H14.2V25zm4.2-10h2.9a2.1 2.1 0 0 0 0-4.2h-2.9z';

(async () => {
  const log = [];
  for (const [file, url] of Object.entries(CODES)) {
    const buf = await QRCode.toBuffer(url, { errorCorrectionLevel: 'M', margin: 4, width: 480 });
    assert.equal(decode(buf), url, file + ' does not decode to ' + url);
    for (const dir of ['public', 'submission']) fs.writeFileSync(path.join(root, dir, file), buf);
    log.push(`${file}: ${url}`);
  }

  // Flyer: one US Letter page. High error correction so a smudged or folded print still scans.
  const qr = await QRCode.toString(SITE, { type: 'svg', errorCorrectionLevel: 'H', margin: 0, color: { dark: '#231f20', light: '#ffffff' } });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: Letter; margin: 0 }
* { box-sizing: border-box } html, body { margin: 0 }
body { width: 8.5in; height: 11in; font-family: Arial, Helvetica, sans-serif; color: #231f20; background: #fff; display: flex; flex-direction: column }
.top { background: #231f20; color: #fff; padding: .45in .6in .4in; }
.brand { display: flex; align-items: center; gap: .18in; font-size: 30pt; font-weight: 700 } .brand b { color: #ffc629 }
h1 { font-size: 40pt; line-height: 1.02; margin: .28in 0 .12in; letter-spacing: -.5pt }
.sub { font-size: 17pt; margin: 0; color: #e8e8e8; line-height: 1.3 }
.mid { flex: 1; display: flex; align-items: center; gap: .45in; padding: .45in .6in .2in }
.qr { flex: none; width: 3.6in; height: 3.6in; padding: .22in; border: 5px solid #231f20; border-radius: .15in; background: #fff }
.qr svg { width: 100%; height: 100% }
ol { margin: 0; padding: 0; list-style: none; counter-reset: s }
li { counter-increment: s; display: flex; gap: .16in; font-size: 18pt; line-height: 1.25; margin-bottom: .26in }
li::before { content: counter(s); flex: none; width: .5in; height: .5in; border-radius: 50%; background: #ffc629; color: #231f20; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 20pt }
li small { display: block; font-size: 12.5pt; color: #444; margin-top: 3pt }
.url { text-align: center; font-size: 20pt; font-weight: 700; margin: .1in 0 .25in; letter-spacing: .3pt }
.fine { border-top: 2px solid #231f20; margin: 0 .6in; padding: .16in 0 .4in; font-size: 10.5pt; line-height: 1.4; color: #333 }
</style></head><body>
<div class="top"><div class="brand"><svg width="54" height="54" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#ffc629"/><path fill="#231f20" d="${P}"/></svg><span>Park<b>.AI</b></span></div>
<h1>Room in West Deck?<br>Check before you drive in.</h1>
<p class="sub">A free student prototype that could show where West Deck may have room, before you circle the levels.</p></div>
<div class="mid"><div class="qr">${qr}</div>
<ol><li><span>Scan the code with your phone camera.<small>Then tap the link that pops up.</small></span></li>
<li><span>Add it to your home screen.<small>iPhone (Safari): Share, then <b>Add to Home Screen</b>.<br>Android (Chrome): tap <b>Add to home screen</b>, or menu ⋮ then <b>Install app</b>.</small></span></li>
<li><span>Open it before you drive in.<small>No app store, no account, no sign-up.</small></span></li></ol></div>
<p class="url">kell-enow.github.io/park.ai</p>
<p class="fine"><b>A student project, not a KSU app.</b> Not affiliated with, run by or endorsed by Kennesaw State University. Counts and estimates
could be out of date or wrong; each one shows its age. Do not use the app while driving. No names, plates, faces or location are collected.</p>
</body></html>`;
  const dir = path.join(root, 'flyer'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'park-ai-flyer.html'), html);
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 150 / 96 });
  await page.setContent(html);
  await page.pdf({ path: path.join(dir, 'park-ai-flyer.pdf'), format: 'Letter', printBackground: true, preferCSSPageSize: true });
  const png = await page.screenshot({ path: path.join(dir, 'park-ai-flyer.png'), fullPage: false });
  const qrOnly = await page.locator('.qr').screenshot();
  // The PDF itself, rasterised by pdf.js in the same browser (served from node_modules through a fake local origin).
  const pdfjs = path.join(root, 'node_modules/pdfjs-dist/build'), pdfFile = path.join(dir, 'park-ai-flyer.pdf');
  const raster = await browser.newPage();
  await raster.route('http://flyer.local/**', r => { const f = new URL(r.request().url()).pathname.slice(1);
    r.fulfill(f === 'flyer.pdf' ? { body: fs.readFileSync(pdfFile), contentType: 'application/pdf' } : f.endsWith('.mjs') ? { path: path.join(pdfjs, path.basename(f)), contentType: 'text/javascript' } : { body: '<!doctype html><body></body>', contentType: 'text/html' }); });
  await raster.goto('http://flyer.local/');
  const pdfPng = Buffer.from(await raster.evaluate(async () => {
    const lib = await import('http://flyer.local/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = 'http://flyer.local/pdf.worker.min.mjs';
    const doc = await lib.getDocument('http://flyer.local/flyer.pdf').promise, pg = await doc.getPage(1), vp = pg.getViewport({ scale: 150 / 72 });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return { pages: doc.numPages, png: c.toDataURL('image/png') };
  }).then(r => { if (r.pages !== 1) throw Error('flyer PDF has ' + r.pages + ' pages'); return r.png.split(',')[1]; }), 'base64');
  await browser.close();

  // Check the flyer as printed: decode the code from the whole flyer image, and from the QR crop.
  const fromFlyer = decode(png), fromCrop = decode(qrOnly);
  assert.equal(fromFlyer, SITE, 'flyer PNG QR decodes to ' + fromFlyer); assert.equal(fromCrop, SITE);
  const fromPdf = decode(pdfPng); assert.equal(fromPdf, SITE, 'flyer PDF QR decodes to ' + fromPdf);
  const pngSize = PNG.sync.read(png); log.push(`flyer/park-ai-flyer.png (${pngSize.width}x${pngSize.height}, 8.5x11 in at 150 dpi): ${fromFlyer}`, `flyer/park-ai-flyer.pdf (1 page, US Letter, rendered by pdf.js at 150 dpi): ${fromPdf}`);
  fs.writeFileSync(path.join(dir, 'qr-check.txt'), `QR decode check, ${new Date().toISOString()} (jsQR)\n` + log.map(l => '- ' + l).join('\n') + `\nAll match exactly.\n`);
  console.log(log.join('\n'), '\nAll QR codes decode to their exact addresses.');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
