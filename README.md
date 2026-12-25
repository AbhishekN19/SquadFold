# SquadFold

SquadFold is a hangout for gaming friends and streamers: link your Steam account to track squad playtime and achievements, compete in daily gaming quizzes, and host live Twitch chat downtime games.

## About

SquadFold brings a friend group's gaming hobbies into one place. Add your friends, link your Steam account to explore what everyone has been playing in an interactive bubble chart, challenge your squad to daily trivia and personalized "Know Your Squad" quizzes, or connect a Twitch channel for live chat games.

It is a personal, non-commercial project built with MongoDB, Express, React, and Node.js (TypeScript on both client and server), developed in the open to learn full-stack development from the basics to production patterns.

Status: **Active development** (Sessions 1–10 merged to `main`; currently building Twitch linking & lifetime chatter leaderboards on `feat/twitch-link`).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Redux Toolkit + RTK Query, Chakra UI v3, D3.js (`d3` v7), ESLint
- **Backend:** Node.js, Express 5, TypeScript (`tsx`), `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `tmi.js`
- **Database:** MongoDB Atlas with Mongoose 9

## Project Structure

- `client/` — React + TypeScript frontend (`features/` Redux slices/APIs/facades, `theme/` Chakra v3 design system, `components/` UI, Vite dev proxy for `/api` → `http://localhost:4000`)
- `server/` — Express + TypeScript API server (`models/`, `routes/`, `services/`, `middleware/`) running on port `4000`

## Progress So Far

### Phase 1: Foundation, Accounts & Friends
- **Session 1 — Setup (`main`):** Git repo, `client/` and `server/` TypeScript scaffolds, Vite `/api` proxy, `GET /api/health`.
- **Session 2 — Database (`feat/database`, PR #1):** Connected MongoDB via Mongoose and updated `/api/health` to report database readiness.
- **Session 3 — Authentication (`feat/auth`, PR #2):** Signup, login, logout, and `/api/auth/me` using `bcryptjs` password hashing and `httpOnly` JWT cookies.
- **Session 4 — Friends & Redux (`feat/friends`, PR #3):** Friend requests (send, accept, decline, cancel, remove with confirmation modal), case-insensitive username uniqueness (`usernameLower`), and Redux Toolkit + RTK Query setup.

### Phase 2: UI Architecture & Steam Integration
- **Session 5 — Chakra UI & Feature-Sliced Redux (`feat/chakra-redux`, PR #4):** Refactored client state into feature-sliced Redux modules (`types`, `api`, `slice`, `facade`) and built a custom dark gaming theme in Chakra UI v3 (`#000000`, `#039FBE`, `#F4AF1B`).
- **Session 6 — Steam Linking (`feat/steam-auth`, PR #5):** Implemented Steam OpenID 2.0 authentication (`/api/steam/auth`, `/callback`, `/unlink`) with server-side verification.
- **Session 7 — Playtime Sync & D3 Bubble Chart (`feat/steam-activity` & `feat/steam-chart`, PRs #6–#7):** Added daily background playtime snapshots (`PlaytimeSnapshot`), friends-only weekly playtime aggregation, an interactive D3 circle-packing bubble chart with Steam game artwork, and an on-demand squad achievement comparison modal.

### Phase 3: Daily Quizzes & Twitch Chat Arcade
- **Session 8 — Daily Puzzle & Leaderboards (`feat/daily-challenge`, PR #8):** Added a multi-tab layout, server-verified **Global Daily Sprint** trivia with streaks, Squad & Global leaderboards (with inline **RECRUIT** button), and reusable centered modals (`SquadModal`).
- **Session 9 — Know Your Squad & UI Remake (`feat/squad-puzzle`, PR #9):** Added personalized **Know Your Squad** quizzes (blurred Steam banners & friend playtime trivia, falling back to public Steam friends), paginated Steam Friends list, sticky gaming `Navbar` with Steam profile avatars, and `HomeHero`.
- **Session 10 — Twitch Chat Arcade (`feat/puzzle-update`, PR #10):** Added live Twitch chat games via `tmi.js` and Server-Sent Events (SSE):
  - **Chat Tug-of-War:** Team Select (`!left` / `!right`) followed by a Datamuse-verified category word battle with Pause/Resume, Reset, and Draw support.
  - **Higher or Lower:** 5-turn Steam All-Time Peak Players duel with streamer pick & per-chatter locked predictions.
  - **Word Scramble:** Unscrambling Steam game titles with progressive hints and session MVP points.

## Roadmap & To-Do List

1. **Interactive Feature Tutorial (To-Do)** — Guided walkthrough explaining what each tab, quiz mode, and tool does for new visitors.
2. **Deep Twitch Integration & Channel Points (To-Do)** — Full Twitch OAuth account linking and Channel Points redemptions/triggers for Twitch Chat Arcade games.
3. **Guest Mode & Quick-Connect Actions (`feat/QoLUpdate`, in progress)** — Allow exploring SquadFold and playing a guest trivia sprint without logging in, plus direct Steam/Twitch connect actions on the Home screen.
4. **Steam Library Game Recommender (`v1.1.0`, shipped)** — Suggest unplayed, low-hour, or classic revisit games from your own Steam library.
5. **Live Steam Higher/Lower (`v1.1.0`, shipped)** — Dynamic live concurrent player pool from Steam without the 10k minimum cap.
6. **Activity Feed (Tab 5, planned)** — Live feed of squad achievements unlocked, new games played, and daily puzzle streaks.

## Local Development

1. Copy `server/.env.example` to `server/.env` and fill in:
   - `MONGODB_URI` (ending in `/squadfold`)
   - `JWT_SECRET`
   - `CLIENT_URL` (`http://localhost:5173`)
   - `STEAM_API_KEY` (from `https://steamcommunity.com/dev/apikey`)
2. Install dependencies and start the API server:
   ```bash
   cd server
   npm install
   npm run dev
   ```
3. In a second terminal, install dependencies and start the client:
   ```bash
   cd client
   npm install
   npm run dev
   ```
