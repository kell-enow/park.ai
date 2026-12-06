# Morning brief: Park.AI student release (Sun Dec 6, 2026, for launch Mon Dec 7)

Everything is on the local branch **`student-release`**. Nothing was pushed, published, posted or sent.
Students only see it after you say yes to the push (see `OPEN-FOR-KELL.md`).

## What changed
| Area | What | Where |
|---|---|---|
| **Failing "publish demo"** | Cause: after the account rename, `monitor/config.json` still said `boots59.github.io`. GitHub Pages does not redirect an old user site, so `scripts/verify-live.cjs` polls a 404 for 6 minutes and fails the "confirm the live site" job. Fixed to `kell-enow.github.io`. Evidence (builder observations on Dec 6, historical, not re-checked): the old address returned 404, and the verifier accepted the then-live commit a124703. Local runs cannot show the current deployment or hosted workflow status. | `monitor/config.json` |
| **Broken QR codes** | The QR images in the app's field kit and in `submission/` pointed at the dead boots59 address. Regenerated and decode-checked. | `public/qr-*.png`, `submission/qr-*.png` |
| **Home-screen app** | Manifest (standalone, `id`, maskable icon), new neutral "P" icons, apple-touch-icon and iOS tags, an Android "Add to home screen" button (beforeinstallprompt), a one-time iPhone tip ("tap Share, then Add to Home Screen"), an install help page, offline app shell after the first visit. All paths relative, so they work under `/park.ai/`. | `public/manifest.webmanifest`, `public/sw.js`, `public/install.html`, `src/app.js` (end), `src/index.template.html` |
| **No KSU marks** | The owl icon in black and gold read like a KSU mark; replaced with a "P". Header "KSU edition" is now "Student project · not a KSU app". | `public/icon-*.png`, `scripts/make-icons.cjs` |
| **Wording** | The Nov 19 replay said "open spaces right now"; now "open spaces in the Nov 19 replay" (sample data says so too). "One tap helps the next driver" is now "could help". | `src/app.js` |
| **Accessibility** | axe-core (installed in the project): fixed a contrast failure, a table you could not scroll by keyboard, the About button's invalid ARIA, landmarks and heading order. Scope of the retained check: WCAG 2.0/2.1 A and AA rules, failing on serious or critical findings, on the first screen and `install.html` at all five sizes and on every screen and dialog at iPhone 15. axe is automated only; no screen-reader or manual audit was done. | `src/styles.css`, `src/index.template.html`, `test/install.check.cjs` |
| **Flyer** | Letter PDF + PNG, big QR, headline, three install steps, disclaimer. | `flyer/` |
| **Tests** | New `npm run check:install`, run locally only. The CI workflow is unchanged from `main` (an earlier edit was reverted after review). | `test/install.check.cjs` |

## Test results (latest run)
- `npm test`: 35 model, 9 detection, 9 monitor, 53 UI tests passed.
- `npm run check:browser`: passed (375 px and 1280 px, offline from file). AI photo check skipped: no `test/fixtures/street.jpg` on this machine (not in git).
- `npm run check:install` (headless Chromium, served under `/park.ai/` like GitHub Pages, gzip on):

| Phone (emulated) | Size | Result | Verdict on screen, slow 4G (1.6 Mbit/s, 150 ms) |
|---|---|---|---|
| iPhone SE | 320×568 | ok: iOS tip shown once, offline ok | 2.7 s |
| iPhone 15 | 393×659 | ok, plus axe on every screen and dialog | 2.9 s |
| iPhone 15 Pro Max | 430×739 | ok | 2.9 s |
| Pixel 7 | 412×839 | ok: install button calls the (simulated) browser prompt, offline ok | 2.9 s |
| Galaxy S9+ | 320×658 | ok | 2.7 s |

  Each phone: manifest/start_url/scope resolve to `/park.ai/`, all icons and the apple-touch-icon return 200, no sideways scroll,
  `?report=parked` and `install.html` (its own heading) open offline. The first visit, counted until the offline shell is saved,
  is about 754 KB compressed (local test server with gzip; GitHub Pages may differ). The Android install event is simulated.
  Chromium stands in for Safari, so one real iPhone check is still on your list.
- `node scripts/verify-live.cjs a124703…`: "Live site confirmed" on Dec 6 (historical; read-only check of the then-live site).

## Flyer
- PDF (print this, US Letter): `flyer/park-ai-flyer.pdf`
- PNG (150 dpi, for screens/sharing): `flyer/park-ai-flyer.png`
- Source: `flyer/park-ai-flyer.html`. Rebuild with `npm run make:flyer`.
- **QR decode result** (jsQR, from the PNG, from the QR crop, and from the PDF itself rendered by pdf.js at 150 dpi): `https://kell-enow.github.io/park.ai/`, exact match including the final slash. Log: `flyer/qr-check.txt`.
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

## Codex review fixes (Dec 6, after `CODEX-REVIEW.md`)
| # | Finding | Fix | Regression test |
|---|---|---|---|
| 1 | The service worker deleted every cache on the origin, including other kell-enow.github.io projects' caches | Deletes only Park.AI's own old caches (`west-deck-v1`, `park-ai-*`) | `check:install` creates `sibling-offline`, `west-deck-v1`, `park-ai-v1`, then asserts the sibling survives and the old Park.AI ones go. Verified it fails on the old worker |
| 2 | Ask answered "Is there room right now?" / "Where should I park?" from the Nov 19 replay as if current, with "just counted"; "leaving" promised to tell the next driver though reports stay on the phone | Count-based answers start "Replay of Thu Nov 19, 2026, 11:58 AM, not live; today could be different." (sample data says so too); "at that count" replaces "just counted"; "leaving" says reports stay on this phone unless shared mode is on | UI test: room, park, soon answers in the replay, the leaving answer, and no label for data typed on the device |
| 3 | Count screen said "Counts are entered by parking monitors" | "Counting pilot: in a pilot, a parking monitor or volunteer could count bays here. No KSU staff take part yet." Same for the sign-in variant and the guide bar; home link is "Counting pilot ›" | UI test on the built page and `src/app.js` |
| 4 | CI workflow was edited | `.github/workflows/ci.yml` restored to `main`; `check:install` stays local | `git diff main -- .github` is empty |
| 5 | Byte count and test scope overstated | Bytes counted only until the offline shell is saved; offline help asserts its own heading; all-screen axe now in the retained test; scope written above | in `check:install` |
| 6 | Install help promised "about 15 seconds" | Now "A few taps" | text change |
| 7 | OPEN-FOR-KELL described the review as a recurring timer | Corrected to event-driven | doc |
| extra | Guide bar on the replay said "Best bet: …" with no date | Now "Nov 19 replay, best bet: …" ("Sample data, best bet: …" for sample) | UI test updated |
| 8 | Flyer PDF QR was not decoded | `make:flyer` renders the PDF with pdf.js (dev dependency) and decodes it | in `make:flyer` |

**Still unverified:** installing on a real iPhone (Safari) and a real Android phone; a printed flyer scanned with a phone camera; the deployed site
(nothing was pushed, so https://kell-enow.github.io/park.ai/ still serves the old version); the hosted publish workflow; Firebase limits.

## Commits on `student-release`
See `git log --oneline main..student-release`. Open items for you: `OPEN-FOR-KELL.md`.
