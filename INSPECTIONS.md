# Phase inspections

Use the commit subjects to locate each milestone. Run commands in the repository root. The frontend and API have independent storage.

| Stage | Implementation | Checks and results | Remaining limit and next step |
| --- | --- | --- | --- |
| 1 | src/cube.ts, Timer.tsx, main.tsx, api.py and migration 001 | 23 browser-unit checks and 1 API check passed. TypeScript and Vite passed. | Random-turn practice scrambles. Next, physical validation. |
| 2 | src/validation.ts, solver.ts, worker.ts, Scene.tsx, Solve.tsx and vendor | 26 frontend tests passed. Chrome rendered the guide at 390 px and advanced one step. | Solutions verified, not necessarily shortest. Next, scanning. |
| 3 | src/Scan.tsx, vision.ts, vision.py | 28 frontend tests and 1 synthetic OpenCV test passed. Reviewed corrections, camera teardown and confirmation. | Camera calibration varies. Next, recording. |
| 4 | src/Record.tsx and stats.ts | 29 frontend tests passed. Pause excluded from elapsed time. Reviewed microphone opt-in, track cleanup and blob revocation. | Clips need export before leaving. Next, reports. |
| 5 | src/report.ts and Analysis.tsx | 31 frontend tests passed. Replay, splits, invalid intervals and still periods checked. | Stillness is uncertain. Next, drills and progress. |
| 6 | src/Academy.tsx, training.ts, Progress.tsx, lessons and generated cases | 33 frontend tests passed. Generated cases checked for legal state and lower-layer preservation. Fixed TypeScript filename collision. | Generated sequences use internal numbering. Next, integration tests. |
| 7 | scripts/e2e.mjs, resources.py, migration 002, Dockerfile and README | 34 Vitest checks, 3 Python tests, production build and Chrome end-to-end run passed. Simulated camera acquisition was intermittent in a reused context. Scanner and recording checks now run in separate contexts. One Starlette test-client deprecation warning remains. | Test on real phones and under varied lighting before relying on scan accuracy. |

Start any current build with npm ci and npm run dev. See the README for Chrome testing, offline use and the optional Python service.


## Firebase release

The public HTTPS build matched the local release byte for byte. All 36 frontend tests passed. Two isolated test identities and an unauthenticated client checked the deployed Firestore rules. Owner create, update and read succeeded. Signed-out and cross-account reads and writes, extra fields and oversized payloads were denied. A separate mobile-width Chrome smoke test registered a temporary account, entered a 12.34-second solve, saved a backup, erased local data, restored and verified the time in Analysis. Temporary records and accounts were removed. These checks do not constitute a full security audit.
