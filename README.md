# BITFIGHT

Real-time **1v1 competitive coding arena** built with Node.js, Express, Socket.IO, MongoDB, Redis, Judge0, and React.

Match against an opponent, race against the mode timer in a split-pane Monaco editor, run sample tests or submit against hidden cases, and climb the Elo leaderboard.

---

## Features

- **Real-Time 1v1 Battles** — Live Socket.IO matchmaking, synchronized match countdowns, forfeit handling, and automatic Elo rating updates.
- **Dual Problem Modes (`DSA` & `Codeforces`)**
  - **DSA**: LeetCode-style function starter code (`cpp`, `javascript`, `python`) wrapped server-side using `driverCode`.
  - **Codeforces**: Full standalone `stdin` / `stdout` programs with normalized output comparison (`\r\n` and trailing-whitespace safe).
- **Mode-Based Queues & Timers** — Separate Redis matchmaking queues per `problemtype` and difficulty (`Blitz / Easy` 10 min, `Standard / Medium` 20 min, `Hardcore / Hard` 30 min) with a 2-minute queue timeout.
- **Problem of the Day (POTD)** — Deterministic daily challenge (`GET /api/potd`) with solo run/submit practice in the Arena (`POST /api/potd/run`, `POST /api/potd/submit`).
- **Reload-Safe Arena** — Active matches restore automatically on reconnect, and typed code per language is persisted in `localStorage`.
- **Leaderboard & Fighter Ranks** — Live rankings and tier progression (`INITIATE`, `CONTENDER`, `VANGUARD`, `APEX`).

---

## Tech Stack

- **Frontend (`client/`)**: React, Vite, Socket.IO Client, `@monaco-editor/react`, Framer Motion, Lucide React
- **Backend (`backend/`)**: Node.js (ESM), Express, Socket.IO, Mongoose (MongoDB), `ioredis` (Redis), JWT, `bcrypt`, Judge0

---

## Project Structure

```text
1v1/
├── backend/
│   ├── src/
│   │   ├── config/        # DB, Redis, and CORS configuration
│   │   ├── controllers/   # Auth & leaderboard controllers
│   │   ├── data/          # Starter problem data
│   │   ├── middleware/    # JWT auth middleware
│   │   ├── models/        # User, Problem, Match, Submission schemas
│   │   ├── routes/        # /api/auth, /api/leaderboard, /api/potd
│   │   ├── scripts/       # Seeding & problem import scripts
│   │   ├── services/      # Matchmaking, match, timer, Elo, Judge0, POTD
│   │   ├── sockets/       # Socket.IO match & queue handlers
│   │   └── server.js      # Express + Socket.IO entrypoint
│   └── package.json
├── client/
│   ├── src/
│   │   ├── components/    # Lobby, ModeGrid, ProblemOfTheDay, Leaderboard, etc.
│   │   ├── utils/api.js   # REST helpers & VITE_API_URL config
│   │   ├── Arena.jsx      # Split-pane problem viewer, Monaco editor & output
│   │   ├── App.jsx        # Auth, socket lifecycle & view routing
│   │   └── index.css      # Muted Amber & Slate terminal theme
│   ├── vercel.json        # SPA rewrite configuration
│   └── package.json
└── render.yaml            # Render Blueprint for backend/
```

---

## Local Development

### Prerequisites
- Node.js 18+
- MongoDB
- Redis
- A Judge0 instance URL

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` with:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
REDIS_URL=your_redis_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
JUDGE0_URL=your_judge0_base_url
CLIENT_URL=http://localhost:5173
```

Optional — seed starter problems:

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd client
npm install
```

*(Optional)* Create `client/.env` if your backend runs on a non-default URL:

```env
VITE_API_URL=http://localhost:5000
```

Start the Vite dev server:

```bash
npm run dev
```

---

## Deployment

### Backend on Render
- Configured via [`render.yaml`](./render.yaml) (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /health`).
- Set environment variables in Render: `PORT`, `MONGO_URI`, `REDIS_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JUDGE0_URL`, `CLIENT_URL`.

### Frontend on Vercel
- Set the Vercel **Root Directory** to `client` (uses [`client/vercel.json`](./client/vercel.json) for SPA routing).
- Set environment variable in Vercel: `VITE_API_URL` pointing to your live Render backend URL.
- Update `CLIENT_URL` on Render to your live Vercel frontend URL.
