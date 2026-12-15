# SquadFold

SquadFold is a hangout for gaming friends: see what your squad is playing and watching, and compete in daily puzzle and trivia challenges.

## About

SquadFold brings a friend group's hobbies into one place. Add your friends, link your Steam account to see what everyone has been playing, take on a daily puzzle or trivia challenge, and share the anime and shows you've been watching.

It is a personal, non-commercial project built with MongoDB, Express, React, and Node.js (TypeScript on both client and server), developed in the open as a way to learn full-stack development from the basics to advanced techniques.

Status: early development (Session 2 in progress).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, ESLint
- **Backend:** Node.js, Express 5, TypeScript (`tsx`)
- **Database:** MongoDB with Mongoose

## Project Structure

- `client/` — React + TypeScript frontend (Vite dev server with `/api` proxied to `http://localhost:4000`)
- `server/` — Express + TypeScript API server running on port `4000`

## Progress So Far

### Session 1: Setup (`main`)
- Initialized Git repository with `.gitignore`, `LICENSE`, and `README.md`.
- Scaffolded `client/` (React + TypeScript + Vite + ESLint) and `server/` (Express + TypeScript).
- Configured Vite dev proxy in `client/vite.config.ts` so `/api` requests forward to `http://localhost:4000`.
- Added `GET /api/health` returning `{"ok": true}`.

### Session 2: Database (`feat/database`, in progress)
- Added `mongoose` to `server/` and updated the `dev` script to load `server/.env` (`tsx watch --env-file=.env src/index.ts`).
- Added `server/.env.example` with `MONGODB_URI=` (actual `server/.env` stays untracked).
- Connected `server/src/index.ts` to MongoDB via `mongoose.connect(uri)` on startup.
- Updated `GET /api/health` to return `{"ok": true, "db": true}` when Mongoose is connected (`readyState === 1`).

## Roadmap

1. **Accounts and friends** — User signup/login and friend/follow requests.
2. **Steam activity page** — "Sign in through Steam", daily playtime snapshots, and weekly activity visualization for friends.
3. **Daily challenge** — Daily puzzle/trivia checked on the server, streaks, and a friends leaderboard.
4. **Watch page** — Manual watch logging and ratings, anime search via the AniList API with caching, and a friends feed.

## Local Development

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` (ending in `/squadfold`).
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
