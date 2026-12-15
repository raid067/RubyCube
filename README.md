# RubyCube

A local-first 3×3 practice studio with a guided scanner, verified two-phase solver, timed solves, video review, lessons and drills. Version 0.7 is a beta release. The browser app works independently of the optional API.

## [Open RubyCube on Firebase Hosting](https://rubycube-studio.web.app/)

The hosted build includes optional private backup under **Settings → Private cloud backup**. Create an email/password account, then select **Back up now**. On a second device, sign in and select **Restore**. Confirmations protect existing backups and local data from accidental replacement. Each account has one snapshot of at most 200,000 JSON characters. This is manual backup, with no background sync or merging. Raw recordings and video frames stay off the server. Anyone using the same browser profile can see its local data after sign-out. Clear local data separately on shared devices.

The Firebase project is rubycube-studio. Firestore Standard uses asia-southeast1 (Singapore). Email/password authentication and the rules in firestore.rules limit access to the authenticated user's own backup. The daily leaderboard permits a public top-25 query. Signed-in participants can publish or withdraw their own self-reported scores. The hosted app loads public web configuration at runtime from Firebase Hosting. The standalone file and localhost retain offline storage. The separate unauthenticated FastAPI service remains local.

### Release checks

From an authorized workstation, install dependencies and run the tests below. Use Node 24. For a frontend-only redeploy, run `npm run build`, then `npx -y firebase-tools@latest deploy --only hosting --project rubycube-studio`. Deploy database changes separately after reviewing firestore.rules. Do not add credential files to Git.

Run `node scripts/check-cloud.mjs` to test access restrictions and `node scripts/live-smoke.mjs` to exercise the deployed interface. These checks create temporary accounts and synthetic records on the live project and remove them in cleanup. Avoid running them in a loop. The smoke test requires Playwright Chromium or CHROME_CHANNEL=chrome.
### Local setup

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For a standalone build run `npm run build` and open `dist/index.html`. The page bundles the solver worker and 3D renderer. Prefer localhost or HTTPS for camera, microphone, clipboard and consistent storage. File URL storage varies by browser.

For a containerized static frontend run `docker build -t rubycube .` and `docker run --rm -p 127.0.0.1:8080:80 rubycube`. Visit http://localhost:8080. The container does not start the Python API. Terminate TLS before using camera features on another device.

The [public feature report](https://rubycube-studio.web.app/feature-report.html) summarizes the current practice and sharing tools.

## [Yellow top drills](https://rubycube-studio.web.app/#/learn?practice=top)

Open Learn → Yellow top drills. Pick Line, L shape or Dot for cross practice, or Sune, Anti-Sune or Pi shape for corner orientation. Try manual turns, hide hints for recall, or follow the suggested moves. A case counts when the target is complete and the bottom two layers are restored. The practice cube starts from an inverse setup. Expand **Set up a real cube** to reproduce the case on your own puzzle.

The header switch on Home, Cube lab, Learn, Algorithms and Settings changes between yellow and white on top. Keep green facing forward. Yellow top puts orange on the right. White top puts red on the right. Saved scans use the original white-top frame internally and are rotated when loaded. Camera classification, net colors and guide labels follow the selected orientation. New sessions default to yellow. Restoring a backup created before this feature selects white. To exercise the practice flow after building, run `node scripts/top-drills.mjs`.
## First solve

1. Choose **Scan cube** to enter stickers by hand or enable the camera. Put the indicated center at the front and the indicated edge at the top. Fit the face in the guide and capture it. If needed, mark the outside corners clockwise from the top left. Select a color and tap any mistaken sticker. Review all faces, including high-confidence estimates.
2. Choose **Confirm cube and validate**. The validator checks center orientation, counts, piece identity, orientation sums and parity. Only a confirmed legal state is kept. To skip scanning, choose **Cube lab**, enter a scramble and select **Solve this scramble**.
3. In **Solve**, press **Solve cube**. The worker builds search tables locally. Each returned sequence must solve the original state when replayed by the independent sticker engine. Cancel stops the worker. Solutions can be longer than necessary.
4. Orbit the cube by dragging. Pinch or scroll to zoom. Use **2D net** for a flat view. Read each turn while facing its center. For physical practice choose **Time guided solve**, confirm each turn with **Next**, then save the guided time. Automatic playback and skipping cancel the manual timer. The saved setup is the inverse of the guide in the normalized center frame.

## Practice tools

- **Cube lab** accepts space-separated URFDLB, MES, xyz, lowercase wide turns and Rw-style aliases. Use a prime to reverse or 2 for half turns. HTM ignores rotations, counts slices as two turns and wide moves as one. QTM doubles the cost of half turns. Facelets use URFDLB order. Read each face row by row with yellow up, green front and orange right in the default orientation.
- **Timer** starts on release after a 320 ms hold. Touch the timer or use Space outside other controls. Inspection starts on the first tap. Starting after 15 seconds adds two seconds and after 17 gives DNF. Stop with another press. Expand a result to change penalties. Random 20-turn scrambles are for practice. Averages trim the fastest and slowest 5% rounded up, with DNFs sorted last.
- **Record** offers timer only, camera, and optional microphone. Pause excludes elapsed time. Record with consent. A recorded clip carries into Analysis in memory. Export the video before leaving the review if you want to keep it. Clips live in memory, capped at 150 MiB. Short captures may not produce a playable frame. Recording is not backed up to the cloud.
- **Analysis** reads a local WebM or MP4 starting at the first move. The low-motion estimator uses sampled changes in the green channel. It does not identify turns. Confirm ranges manually in seconds, for example `2.1-2.8 7-8`. Add executed moves and cumulative cross, F2L and OLL end times. TPS uses raw execution seconds. Replay indicates whether a transcript solves the stored scramble. It cannot confirm a physical turn was made. Regrips, lockups and missed turns require manual review.
- **Learn** has 24 short lessons with move demonstrations, exercises and quizzes. **Algorithms** includes selected two-look examples, generated OLL, PLL, COLL and ZBLL cases, CLL practice using corner-equivalent COLL sequences, an introductory insertion and custom drills. The generated IDs are internal, not standard case numbers. Search solutions prioritize correctness over finger tricks. Recognition, execution and self-scored accuracy determine review timing. Regenerate the catalog with `npm run cases`.
- **Progress** filters historical metrics and charts by date, session, method, cube and practice type. Session labels are editable in Analysis. General dashboard records cover all practice types, including guided solves. The coach uses local rules and recorded evidence. It is not a connected language model.

## Storage and camera limits

The browser keeps a confirmed scan, times, annotations, preferences, lesson completions and attempts in localStorage. **Settings** exports JSON and clears this browser's data. Downloaded files and API records are separate. Clearing data is logical deletion, not forensic erasure. No cloud account or API key is required.

The browser fits grid lines near the guide and samples a perspective-corrected grid with median HSV estimates. Scores are heuristics, not calibrated probabilities. Shadows, reflections, small faces and unusual color schemes can fail. `vision.py` provides a separate offline OpenCV contour detector for BGR arrays. Neither path has been benchmarked on a real camera fleet.

## Optional local API

Use Python 3.12 in a virtual environment with Node 24 on PATH. Run from this directory.

```sh
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn api:app --host 127.0.0.1
```

Visit http://127.0.0.1:8000/docs for the OpenAPI contract. FastAPI uses SQLAlchemy and SQLite in ruby.db. Set DATABASE_URL before migration and startup for another database. PostgreSQL requires its own driver and has not been tested. Keep this unauthenticated single-user service on loopback. The browser does not silently send data to it.

The API supports validated facelet scans, solving, verification, move metrics, timed results, recording metadata, statistics, generated cases, attempts, lessons, recommendations and deletion. It accepts no video uploads. The solver launches a bounded Node process per request using JSON on standard input. No shell command is built from move text. DELETE /api/user/data clears API records only.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
python -m pytest test_api.py test_vision.py
```

The browser test uses simulated camera input at 390 × 844. To use installed Google Chrome instead of downloading Chromium set CHROME_CHANNEL to chrome. See [phase inspections](INSPECTIONS.md) for milestones and known limitations.

## Project map

| Directory | Purpose |
| --- | --- |
| src | React, TypeScript, Zustand, Tailwind, Three.js, training content and Vitest tests |
| scripts | End-to-end tests, case generator and Node bridge |
| migrations | Alembic revisions for solves and versioned records |
| vendor | cubejs 1.3.2 cube and solver modules adapted to ES modules under the [upstream license](vendor/LICENSE) |

Developer entry points include src/main.tsx, src/cube.ts, src/validation.ts, api.py and resources.py. Avoid committing local databases, environment files, recordings or exports.

## Practice upgrades

Use Learn to open the CFOP cross trainer. Timer supports optional live CFOP splits with S or the on-screen button, a scramble preview and hidden running time. Open Settings to import a csTimer file locally. The public report links to these features.

## On-device AI video review

In Analysis, choose an MP4 or WebM file or carry over a clip directly from Record. Analyze with AI samples up to the first three minutes using the MediaPipe Hand Landmarker. The model and WebAssembly load from the same site on first use. Use a hosted or localhost build for AI review. Video and audio never leave the browser. The report estimates visible activity, quiet sections and tracking gaps. Exact cube turns, TPS and CFOP splits still use manual annotations. The model source and attribution are in public/models/NOTICE.txt.

## Solve reconstruction and training

Open Analysis to record virtual moves, replay a reconstruction, inspect CFOP checkpoints and compare with a verified two-phase solution. A shareable replay opens without a RubyCube account. Algorithms saves known cases and preferred sequences. Learn includes a CFOP roadmap and finger-trick loops. Progress tracks milestones and UTC practice streaks.

### Reconstructing a camera recording

In Analysis, import an MP4 or WebM with its starting scramble and solve duration. Pause on the scrambled cube, select **Use current frame as start**, then mark the seven corners in the diagram. Track turns and use the timestamps to inspect individual moves. Correct missing or incorrect turns at the playhead before saving annotations. A sequence that reaches solved also produces CFOP checkpoints.

This experimental local tracker samples the top, front and right faces, compares their sticker colors with legal face turns and cube rotations, and requires two consistent observations. Use an unmirrored, steady camera with all six colors visible in the initial scramble. Fast turning, glare, hand occlusion and cube translation can interrupt reconstruction. Inspect the full clip even when a candidate sequence reaches solved.

The browser regression test uses a generated VP8 clip with six known moves in scripts/fixtures. Run node scripts/check-camera-turns.mjs after building. The hosted bundle loads the 3D renderer, Firebase and AI video code on demand. Firebase serves dist-hosted; dist/index.html remains the standalone edition.
