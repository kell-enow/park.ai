# Morning brief: Park.AI student release (Sun Dec 6, 2026, for launch Mon Dec 7)

Everything is on the local branch **`student-release`**. Nothing was pushed, published, posted or sent.
Students only see it after you say yes to the push (see `OPEN-FOR-KELL.md`).

## What changed
| Area | What | Where |
|---|---|---|
| **Failing "publish demo"** | Cause: after the account rename, `monitor/config.json` still said `boots59.github.io`. GitHub Pages does not redirect an old user site, so `scripts/verify-live.cjs` polled a 404 for 6 minutes and failed the "confirm the live site" job. Fixed to `kell-enow.github.io`. Proof: the verifier now confirms the live site (`Live site confirmed: commit a124703`); the old address returns 404. | `monitor/config.json` |
| **Broken QR codes** | The QR images in the app's field kit and in `submission/` pointed at the dead boots59 address. Regenerated and decode-checked. | `public/qr-*.png`, `submission/qr-*.png` |
| **Home-screen app** | Manifest (standalone, `id`, maskable icon), new neutral "P" icons, apple-touch-icon and iOS tags, an Android "Add to home screen" button (beforeinstallprompt), a one-time iPhone tip ("tap Share, then Add to Home Screen"), an install help page, offline app shell after the first visit. All paths relative, so they work under `/park.ai/`. | `public/manifest.webmanifest`, `public/sw.js`, `public/install.html`, `src/app.js` (end), `src/index.template.html` |
| **No KSU marks** | The owl icon in black and gold read like a KSU mark; replaced with a "P". Header "KSU edition" is now "Student project · not a KSU app". | `public/icon-*.png`, `scripts/make-icons.cjs` |
| **Wording** | The Nov 19 replay said "open spaces right now"; now "open spaces in the Nov 19 replay" (sample data says so too). "One tap helps the next driver" is now "could help". | `src/app.js` |
| **Accessibility** | axe-core (installed in the project) over every screen and dialog: fixed a contrast failure, a table you could not scroll by keyboard, the About button's invalid ARIA, landmarks and heading order. The app now has 0 axe violations. | `src/styles.css`, `src/index.template.html` |
| **Flyer** | Letter PDF + PNG, big QR, headline, three install steps, disclaimer. | `flyer/` |
| **Tests** | New `npm run check:install`. CI runs it too (file changed locally, not run on GitHub). | `test/install.check.cjs`, `.github/workflows/ci.yml` |

## Test results (latest run)
- `npm test`: 35 model, 9 detection, 9 monitor, 51 UI tests passed.
- `npm run check:browser`: passed (375 px and 1280 px, offline from file). AI photo check skipped: no `test/fixtures/street.jpg` on this machine (not in git).
- `npm run check:install` (headless Chromium, served under `/park.ai/` like GitHub Pages, gzip on):

| Phone (emulated) | Size | Result | Verdict on screen, slow 4G (1.6 Mbit/s, 150 ms) |
|---|---|---|---|
| iPhone SE | 320×568 | ok: iOS tip shown once, offline ok, axe 0 serious | 2.6 s |
| iPhone 15 | 393×659 | ok | 2.8 s |
| iPhone 15 Pro Max | 430×739 | ok | 2.7 s |
| Pixel 7 | 412×839 | ok: install button calls the browser prompt, offline ok | 2.8 s |
| Galaxy S9+ | 320×658 | ok | 2.6 s |

  Each phone: manifest/start_url/scope resolve to `/park.ai/`, all icons and the apple-touch-icon return 200, no sideways scroll,
  `?report=parked` and `install.html` open offline. First visit downloads about 1.1 MB including what the offline shell saves.
  Chromium stands in for Safari, so one real iPhone check is still on your list.
- `node scripts/verify-live.cjs a124703…`: "Live site confirmed" (read-only check of the current live site).

## Flyer
- PDF (print this, US Letter): `flyer/park-ai-flyer.pdf`
- PNG (150 dpi, for screens/sharing): `flyer/park-ai-flyer.png`
- Source: `flyer/park-ai-flyer.html`. Rebuild with `npm run make:flyer`.
- **QR decode result** (jsQR, from the rendered flyer image and from the QR crop): `https://kell-enow.github.io/park.ai/`, exact match. Log: `flyer/qr-check.txt`.
- Note: the QR opens the live site, which is the **old** version until `student-release` is published.

## Preview it yourself
One-time setup in the project folder:
```powershell
npm ci
$env:PLAYWRIGHT_BROWSERS_PATH='0'; npx playwright install chromium   # only for the checks; stored inside node_modules
npm run fetch-model                                                   # optional: the AI count
npm run build
```
**On this PC:** `npm run serve`, then open http://127.0.0.1:8080/park.ai/

**On a phone on the same Wi-Fi:**
```powershell
$env:HOST='0.0.0.0'; npm run serve
```
It prints a line like `on a phone on the same Wi-Fi: http://192.168.x.x:8080/park.ai/`. Open that on the phone (allow Node through
Windows Firewall on a *private* network if asked). Limits over plain http on Wi-Fi: phones only run service workers and the Android
install prompt on https or localhost, so offline mode and the install button will not appear there; the iPhone tip and the layout
can be checked. The full install flow needs the https site after publishing.

**Run the checks:** `$env:PLAYWRIGHT_BROWSERS_PATH='0'; npm test; npm run check:browser; npm run check:install`. Screenshots land in `screenshots/`.

## Commits on `student-release`
See `git log --oneline main..student-release`. Open items for you: `OPEN-FOR-KELL.md`.
