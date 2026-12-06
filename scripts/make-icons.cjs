// Draws the app icons in public/ from one SVG: a gold "P" on the app's black. An original mark, not a KSU logo.
//   node scripts/make-icons.cjs        (needs Playwright's Chromium: PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install chromium)
// "any" icons fill most of the square; the maskable icon keeps the P inside the central safe circle (80%), because
// Android crops it to a circle, squircle or rounded square.
const { chromium } = require('playwright'), path = require('node:path');
const P = 'M10 25V7h7.2a5.9 5.9 0 0 1 0 11.8H14.2V25zm4.2-10h2.9a2.1 2.1 0 0 0 0-4.2h-2.9z'; // same path as the header mark
const svg = (size, scale) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
<rect width="32" height="32" fill="#231f20"/><g transform="translate(16 16) scale(${scale}) translate(-16 -16)">
<rect x="4" y="4" width="24" height="24" rx="5" fill="#ffc629"/><path transform="translate(16 16) scale(.8) translate(-16 -16)" fill="#231f20" d="${P}"/></g></svg>`;
const ICONS = [['icon-180.png', 180, 1.12], ['icon-192.png', 192, 1.12], ['icon-512.png', 512, 1.12], ['icon-maskable-512.png', 512, 0.82]];
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  for (const [file, size, scale] of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0">${svg(size, scale)}</body>`);
    await page.locator('svg').screenshot({ path: path.join(__dirname, '../public', file), omitBackground: false });
    console.log('wrote public/' + file);
  }
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
