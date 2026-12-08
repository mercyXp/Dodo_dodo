# DODO DODO

> **"Find the number. Keep the rhythm. Don't lose your place."**

An original, fast-paced number-finding and rhythm-concentration game built natively on **Reddit Devvit Web** (`@devvit/web` 0.15.7) with React, TypeScript, Tailwind CSS, Hono, and Redis.

---

## How to Play

1. **Press START** in the center of the board to begin the **Dodo Dodo** rhythm (`Do-do, Do-do... COUNT!`).
2. **Count and tap numbers in order** (`1, 2, 3, ...`) scattered randomly around the central hub before the next beat arrives.
3. **Choose your speed** before starting: **Slow (Original)**, **Normal**, or **Fast**.
4. **Strict Restart Rule**: Tapping a wrong number or missing a beat immediately ends the attempt (`YOU LOST THE RHYTHM!`) and restarts the level from **1**.
5. **Beat the Level**: Find all numbers from `1` to the level's maximum to earn **DODO MASTER!** and unlock the next level.

---

## Game Modes

- **Daily Challenge (Primary Mode)**:
  - Deterministic daily puzzle seeded from the current **UTC calendar date** (`YYYY-MM-DD`).
  - Every Reddit player gets the **exact same level and number arrangement** on the same UTC day.
  - Tracks completion time, accuracy, daily leaderboard rank (via Devvit Redis), and consecutive daily streaks.
  - Once completed for today, your official daily score is locked in and you can still replay in practice mode without inflating streaks or duplicating leaderboard entries.
- **Solo Practice (Levels 1–19)**:
  - Progress through all **19 levels** starting at `1–10` and increasing by `5` each level (`1–15`, `1–20`, ..., up to **Level 19: `1–100`**).
  - Every practice run generates a fresh random non-overlapping layout.
- **Pass & Play (2 Players)**:
  - Local 2-player turn-based mode on the same device: Player 1 completes or loses the rhythm, passes the device to Player 2 on a fresh random board, and compares progress & completion time.

---

## Level Progression

| Level | Numbers | Level | Numbers |
|---|---|---|---|
| 1 | 1–10 | 11 | 1–60 |
| 2 | 1–15 | 12 | 1–65 |
| 3 | 1–20 | 13 | 1–70 |
| 4 | 1–25 | 14 | 1–75 |
| 5 | 1–30 | 15 | 1–80 |
| 6 | 1–35 | 16 | 1–85 |
| 7 | 1–40 | 17 | 1–90 |
| 8 | 1–45 | 18 | 1–95 |
| 9 | 1–50 | 19 | 1–100 |
| 10 | 1–55 | | |

---

## Tech Stack & Architecture

- **Platform**: Reddit Devvit Web (`@devvit/web`, `@devvit/start`)
- **Frontend**: React 19, TypeScript, Tailwind CSS 4, Vite (`src/client/splash.tsx` inline feed view + `src/client/game.tsx` expanded view)
- **Backend**: Hono server (`src/server/index.ts`) running inside Devvit serverless runtime
- **Storage**: Devvit Redis (`src/server/storage/store.ts`) for player stats, unlocked levels, streaks, and daily UTC leaderboards
- **Core Engine**: Pure TypeScript state machine & deterministic board generator (`src/shared/`) tested with Node's built-in test runner

```text
src/
  client/
    audio/         # Web Audio synthesizer + custom audio recording integration
    components/    # NumberBoard and custom SVG artwork
    hooks/         # Devvit bootstrap/submission hook & UTC midnight countdown
    screens/       # Welcome, MainMenu, LevelSelect, Gameplay, Settings, Outcomes, Leaderboard, Stats, HowToPlay
    splash.tsx     # Lightweight inline Reddit feed card
    game.tsx       # Full interactive game app
  server/
    core/          # Custom post creation (reddit.submitCustomPost)
    routes/        # /api/bootstrap, /api/daily/submit, /api/practice/record, menu & onAppInstall triggers
    storage/       # Devvit Redis persistence & server-side score validation
    game.test.ts   # Unit test suite
  shared/
    board.ts       # Non-overlapping random/seeded board layout generator
    daily.ts       # Deterministic UTC daily challenge seed & rotation
    engine.ts      # Game state machine (READY, COUNTING, PLAYING, PAUSED, FAILED, COMPLETED)
    levels.ts      # 19-level definitions & tempo configurations
    rng.ts         # Mulberry32 seeded PRNG & Fisher-Yates shuffle
    scoring.ts     # Leaderboard ranking, server validation, pass-and-play comparison
    types.ts       # Shared TypeScript type definitions
```

---

## Custom Audio Recording Integration

Dodo Dodo works out of the box using a built-in Web Audio API synthesized rhythm (with full mute, volume, and tempo controls).

To use **your own original recorded Dodo Dodo beat**:
1. **Static Bundle Option**: Save your recording as `public/audio/dodo-beat.mp3` (or `.wav` / `.ogg`), then rebuild (`npm run build`). The audio engine automatically detects and loops it during gameplay.
2. **Runtime Picker Option**: Open **Settings** (gear icon or Pause menu) and click **Load File** under *Custom Dodo Beat Audio* to test any local audio file immediately.

---

## Development & Testing Commands (Windows 11)

Make sure **Node.js 24+** (this project was verified with Node v26.14.0) is available in your terminal.

```powershell
# Install dependencies
npm install

# Run unit tests (engine, 19 levels, board non-overlap, daily determinism, leaderboard validation)
npm run test:unit

# TypeScript type check
npm run test:types

# ESLint check
npm run lint

# Production build (client splash + game + server bundle)
npm run build
```

---

## Deploying & Playtesting on Reddit Devvit

1. **Authenticate with Reddit Devvit**:
   ```powershell
   npx devvit login
   ```
   Follow the browser prompt to authorize the Devvit CLI with your Reddit account.

2. **Create a Public Test Subreddit** (if you don't already have one):
   - On Reddit, create a public test subreddit such as `r/DodoDodoPlaytest`.

3. **Run Live Playtest**:
   ```powershell
   npx devvit playtest <your-test-subreddit>
   ```
   (For example: `npx devvit playtest DodoDodoPlaytest`)

4. **Upload App Without Publishing Publicly**:
   ```powershell
   npm run deploy
   ```
   This runs `test:types`, `lint`, and `devvit upload`.

5. **Create an Interactive Game Post**:
   - Installing the app triggers `onAppInstall` automatically to create the first interactive post, **or** open your test subreddit's **Mod Tools / Subreddit Menu** and click **"Post Dodo Dodo Challenge"**.
   - Open the post on Reddit and click **Play Daily Challenge** to play inside the Reddit interactive post!

---

## Known Limitations

- **Pass & Play** is local same-device 2-player turn-based play (not live online matchmaking).
- **Guest / Unauthenticated Sessions**: Players not signed into Reddit can still play Practice and Pass & Play locally, while persistent progress and Daily Leaderboard submissions require a signed-in Reddit account.
- **Custom Audio File Upload** in Settings uses an in-session browser object URL; to ship a permanent custom beat inside Reddit, place the file at `public/audio/dodo-beat.mp3` before running `npm run build` / `devvit upload`.
