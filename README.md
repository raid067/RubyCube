# RubyCube · Phase 2

Open dist/index.html directly in a modern browser for offline practice. For stable browser storage use a consistent local web address. Browsers can restrict storage for file URLs. Export solves in Settings before clearing storage or changing origins.

## Frontend

From the project directory with Node 24 and npm installed, run

```
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm test` for Vitest and React Testing Library. Run `npm run build` for strict TypeScript checking and the standalone HTML build.

- Home shows the current random 20-turn practice scramble, daily goal of five, statistics and recent results. Scrambles are random moves, not competition random states.
- Cube lab accepts space-separated URFDLB, MES, xyz, lowercase wide turns or Rw-style notation with optional prime or 2. Simplify combines adjacent identical turn types. Invert reverses the sequence. Use in timer commits edits.
- Facelets use URFDLB order with each face read row by row from outside. White up, green front and red right are the initial orientation. Net letters indicate positions. Rotations cost zero, slices count as two outer turns, wide moves as one, and QTM doubles the cost of half turns.
- Timer starts on release after a 320 ms hold. Use Space with focus outside form controls or touch the large time. With inspection enabled tap once first. Starting after 15 seconds adds two seconds and after 17 marks DNF. Tap or press again to stop and save. Leaving the timer page abandons an active run.
- Expand a result to correct penalties or delete it. Averages trim one fastest and slowest result for 5 and 12. DNF sorts last. Progress includes all local results. No video, accounts or automatic network sync.

## Optional backend

Use Python 3.12 in a virtual environment. Run from this directory.

```
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m pytest test_api.py
python -m uvicorn api:app --host 127.0.0.1
```

Visit http://127.0.0.1:8000/docs for solve creation, recent results and deletion. SQLite uses ruby.db by default. Set DATABASE_URL before migration and server startup to change the SQLAlchemy connection. PostgreSQL needs a matching driver and has not been tested. The API is an independent single-user development service without authentication. Keep it on loopback. Browser records stay separate.

## Source map

- src/main.tsx, Viewer.tsx and style.css implement navigation, dashboard, lab, net and theme.
- src/cube.ts generates sticker permutations using integer 3D coordinates.
- src/Timer.tsx, stats.ts and store.ts handle timing, trimming and Zustand persistence.
- api.py and migrations contain the FastAPI, SQLAlchemy and Alembic foundation.
- src/app.test.tsx and test_api.py cover engine, UI and API behavior.


## Solve

Choose Solve to load the current scramble or use Cube lab → Solve this scramble. Paste facelets in URFDLB order using the color legend. Keep white up and green in front for a standard orientation. View side faces with U above them. Read U with B at the top and D with F at the top. Other whole-cube orientations are supported. For each turn look at the named face directly. Camera orbit only changes the view.

The local worker builds two-phase search tables on demand. Cancel terminates the worker. Every result must solve the original facelets in the independent engine before playback. The sequence length category is a rough guide, not a measure of human difficulty. The solver does not guarantee shortest paths. Use Next after performing each turn, Play for automatic playback, or select a move to jump to its starting position. Open Compare for the net before and after. WebGL failure falls back to a net.

- src/validation.ts groups sticker coordinates into oriented pieces and checks parity.
- src/solver.ts and worker.ts wrap cubejs 1.3.2. vendor/solve.js combines its cube and solve modules adapted for ES modules. See vendor/LICENSE.
- src/Solve.tsx and Scene.tsx implement the guide and Three.js viewer.
- src/solver.test.ts covers physical validation and replay.

Phase 3 is camera scanning with confidence scoring and manual correction. No camera verification, recording, automatic analysis or training is included yet.
