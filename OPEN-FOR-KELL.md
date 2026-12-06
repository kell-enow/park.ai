# Open for Kell: decisions and steps only you can take

Nothing below was done for you. Each needs your yes or your hands.

## 1. Publish `student-release` (waits for your yes)
The flyer QR opens https://kell-enow.github.io/park.ai/, which still serves the old version (commit a124703) until this branch is published.
Following `docs/SHIPPING.md`:
1. Review: `git log --oneline main..student-release` and `git diff main..student-release -- src public`.
2. Push the branch and open a pull request into `main`: `git push -u origin student-release`.
3. Checks run on the pull request (the CI workflow is unchanged; run `npm run check:install` locally first). When green, merge: *publish demo* runs, publishes and confirms the live site, now against the right address.
4. Do this **before** posting flyers, and leave time for a re-run if a check fails.

## 2. Before posting the flyer
- **Check KSU's flyer and posting rules** (where printed material may go, whether it needs approval or a stamp from student life or the building, size limits, removal dates). Nothing about posting was looked up or done.
- Test the printed flyer once: scan it from arm's length with an iPhone and an Android camera.
- The flyer says the app is not affiliated with or endorsed by KSU. Keep that line if you edit it.

## 3. One real-phone check after publishing
Headless Chromium emulated iPhone and Android sizes; it is not Safari. On a real iPhone: open the site in Safari, see the tip once,
Share > Add to Home Screen, open from the icon (standalone, no browser bar), turn on airplane mode and reopen. On Android Chrome: the
"Add to home screen" button and the installed icon (maskable "P").

## 4. Product decisions I did not make
- **The "Rate Park.AI" review (13 questions) opens by itself** about 2 minutes into a visit (75 s from the `?try` link), and again on later events: returning to the tab, the pointer leaving the top of a desktop window, or finishing a check-in or report. "Not now" only blocks it for at least a minute; it is not a timer, but it keeps returning on those events until sent. For a "simple, quick" first visit, consider asking once, or only after a report. Not changed.
- **Reviews are sent** anonymously to the existing Firebase database (`Settings.syncUrl`). A student launch could bring many more writes: check the database rules' limits and the Firebase free-tier quota. No test in this work sent anything.
- **Black and gold colours** are kept (they are the app's sign style). The owl icon was replaced because it read like a KSU mark. If you want a different look, edit `scripts/make-icons.cjs` and run `npm run make:icons`.
- **Load speed**: the page is one 1.26 MB file (370 KB compressed) because the 3D model and three.js are inlined. About 2.7 s to the verdict on slow 4G in tests. Splitting the 3D viewer into a separate, deferred file would speed the first screen; not done, to keep the change small before launch.

## 5. Small things to know
- Git commits on this branch are authored as "Claude (builder for Kell)" (set in this clone only). Change with `git commit --amend --reset-author` per commit if you prefer your name.
- `submission/Park-AI-pitch.pdf` and the demo videos still show the old `boots59.github.io` address (binary files, not edited). `docs/CHANGELOG.md` keeps its old entries as written.
- Playwright, axe, qrcode, jsqr, pngjs and pdfjs-dist are dev dependencies. The CI workflow is unchanged: if you want `check:install` in CI, that is your call (it adds CI work).
- Codex's review is in `CODEX-REVIEW.md`; every blocking, should-fix and nice-to-fix item was addressed (see MORNING.md).
- No features needing accounts, keys or real sends were added, so there are no new stubs.
