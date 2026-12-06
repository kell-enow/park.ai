# Park.AI student release review — December 6, 2026

**Hold the student launch for findings 1–3.** The install shell and both flyer QR codes work locally. Students following the flyer enter a historical replay. Parts of that experience still present the replay as current or imply a staffed service.

Reviewed the five commits from the verified merge base with local main, `4ec0b5b`, through `student-release` at `3c27910`. Findings include inherited behavior where it affects this launch.

## Blocking

1. **Installing this release deletes other apps’ offline caches on the same origin.** In `public/sw.js`, activation deletes every Cache Storage entry except `park-ai-v2`. GitHub Pages project paths share their owner’s origin. **Reproduce:** On a fresh local origin create a cache named `sibling-offline` from a sibling page, open `/park.ai/`, wait for its worker to control the page, then inspect `caches.keys()`. Only `park-ai-v2` remained on both tested phone profiles. This cleanup existed in the old worker, but installing the changed worker runs it again. Delete only known obsolete Park.AI cache names, including `west-deck-v1`. Verify that the sibling cache survives an upgrade.

2. **Ask presents the November replay as an answer about parking now.** Open the flyer destination in a fresh profile, tap **Ask**, then **Is there room right now?** or **Where should I park?**. In `src/app.js` (the `room` and `park` answers around lines 202–211), a known bay produces an unqualified verdict or a recommendation that can say “just counted.” The updated home-screen hero qualifies the date, but these answers do not. Include the replay date in the answer itself and qualify directions based on it. Also scope “tell the next driver” in the leaving answer to shared mode. At the flyer URL a parking report stays on the same device (`shareReport`, line 846).

3. **The Count screen implies active monitor participation.** Open **Count** on a fresh device and read “Counts are entered by parking monitors” under “Staff only” (`src/index.template.html:52`). About explicitly says participation still needs confirmation. Describe what a monitor *could* do in a pilot, including the alternate wording in `src/app.js:495`. I found no explicit KSU partnership, endorsement, measured time-saving, or verified live-accuracy claim on the flyer. The flyer and app header use the Park.AI P mark and disclaim affiliation.

## Should fix

4. **The release adds a CI step despite the no-new-CI limit.** Reproduce with `git diff main..student-release -- .github/workflows/ci.yml`. The existing workflow gains a step that runs `check:install` and changes its browser setup. No new workflow file was created. If the limit covers additional CI execution, remove the workflow edit before shipping and keep the install check local. No hosted CI ran during this review.

5. **MORNING overstates what the retained tests measure.** In `test/install.check.cjs`, trace the byte counter from context creation to the final result. It includes reloads, help-page visits and other test traffic. The 1,120 KB recorded per profile cannot be attributed to the first visit. The axe check covers the initial app and help page, selected WCAG tags, and fails on serious/critical findings only. The offline help assertion accepts the app shell’s title as well as the help page’s. Stop counting after the first shell installation, assert the help heading, and describe the accessibility scope or retain evidence for the separate all-screen audit. My independent offline help check did find the correct heading.

6. **Install help promises an unmeasured duration.** Open `/park.ai/install.html` and read “It takes about 15 seconds.” The measured times cover rendering the parking verdict. Neither phone OS completed a timed native install in the test. Remove the duration or substantiate it before using it in launch copy.

## Nice to fix

7. **OPEN-FOR-KELL describes a snooze as a recurring timer.** Read `closeReview()` and the triggers around `src/app.js:308–331`. After the initial prompt, dismiss it and leave the page open without interacting. Dismissal sets a one-minute minimum interval. Another qualifying event must trigger the prompt again. Describe the event-driven behavior.

8. **The flyer generator can report a good PDF QR without decoding it.** Inspect the final checks in `scripts/make-flyer.cjs`: both decodes use browser screenshots, while the PDF check counts pages. Decode a rasterization of the final PDF when regenerating it. Both committed deliverables independently passed in this review.

## Verification

| Check | Observed locally |
| --- | --- |
| `npm test` | Passed. 35 model, 9 detection, 9 monitor and 51 UI tests. |
| `npm run check:browser` | Passed at 375 and 1280 px. Offline 3D selection, local manual tally/save and field log worked. AI photo inference skipped because the fixture is absent. |
| `npm run check:install` | Passed on emulated iPhone SE, 15, 15 Pro Max, Pixel 7 and Galaxy S9+. Verdict appeared in 2.4–3.0 s under the test throttle. The Android event and acceptance are simulated. |
| PWA and paths | Manifest id, scope and start resolve to `/park.ai/`, with standalone display. Icon PNG dimensions match 180, 192, 512 and 512 maskable. Apple touch icon and iOS tags passed. iPhone tip appeared once. Offline start, parked shortcut and install help worked. |
| Additional phone flows | On iPhone SE and Pixel 7 profiles at the local Pages path, opened Levels, Deck, About and Ask. Entered an invented “a few” report, reopened Report via the leaving shortcut and recorded leaving. Both confirmations appeared. External page requests were blocked for these exercises. Offline help displayed its own heading. |
| Printable flyer | Rendered the committed one-page 612 × 792 pt US Letter PDF and visually checked the P mark, instructions and disclaimer. Decoded that render and the separate 1275 × 1650 PNG with jsQR. Each payload was exactly `https://kell-enow.github.io/park.ai/`, including the final slash. |
| Publish demo | The verifier reads the corrected `monitor/config.json` site. With fetch mapped to local build artifacts it requested the expected version, page and model under that prefix and accepted the exact candidate SHA. The publish workflow ignores monitor-only pushes, but this branch also changes publishable app files. |

**Handoff accuracy.** MORNING’s branch, test totals, fixture skip, paths, install behavior and flyer destination checked out. Treat its old-site 404, prior live SHA and “Live site confirmed” as historical builder observations. The local verifier run establishes candidate artifact consistency only. OPEN-FOR-KELL correctly reserves real Safari/Android installation, printed scans, posting permission and publication for Kell. Its Firebase review-write disclosure matches the submit handler, including on the default replay. A physical scan, native installation, current deployment, and hosted workflow status remain unverified.

**Hard limits.** The review used existing local dependencies, loopback and disposable browser storage. No commit, remote change, push, PR, hosted CI, account action, key, spend, publish or Firebase submission occurred. The local diff identifies the CI change above. Local history alone cannot establish every action taken outside the checkout by the builder.
