# FarLeague 🎯

**The daily social tap game for Farcaster.** Your score is ranked against everyone you follow — not the global leaderboard. Beat your network, one day at a time.

![FarLeague](https://img.shields.io/badge/Farcaster-Mini%20App-8B5CF6?style=flat-square)
![Base](https://img.shields.io/badge/Base-Ready-0052FF?style=flat-square)
![Celo](https://img.shields.io/badge/Celo-Ready-FCFF52?labelColor=000&style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## What it is

FarLeague is a 30-second daily reflex game embedded as a Farcaster Mini App. Circles appear on screen and shrink — tap them before they vanish. Hit fast for bonus points. Build combos. Then see exactly how your score stacks up against the people you follow.

The social graph IS the game mechanic. No random global leaderboard — just your network.

### Core loop

1. **Tap** — circles appear at random positions with a timer ring that shrinks to zero
2. **Combo** — chain hits within 800ms of each other for multipliers
3. **Speed bonus** — hitting early in a circle's life scores up to 4× base points
4. **Share** — one-tap cast your score to your followers, triggering them to play
5. **Rank** — see where you stand among everyone you follow on Farcaster

---

## Quick start

```bash
# Clone and install
git clone https://github.com/your-username/farleague.git
cd farleague
npm install

# Run dev server (port 5000)
npm run dev

# Open http://localhost:5000
```

> Works fully in demo mode without any API keys. Plug in `NEYNAR_API_KEY` to activate real social graph leaderboards.

---

## Environment variables

Create a `.env` file (or set in your deployment platform):

```env
# Required for real Farcaster social graph leaderboards
# Get yours free at https://neynar.com
NEYNAR_API_KEY=your_neynar_api_key

# Your deployed app URL (for the farcaster.json manifest)
APP_URL=https://your-app.vercel.app

# Optional: port override (default: 5000)
PORT=5000
```

Without `NEYNAR_API_KEY`, the app runs in demo mode with a set of mock Farcaster profiles on the leaderboard.

---

## Deploy to Vercel (recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Build
npm run build

# Deploy
vercel --prod
```

Then set `APP_URL` and `NEYNAR_API_KEY` as environment variables in the Vercel dashboard.

---

## Register as a Farcaster Mini App

After deploying to a public URL:

1. Go to [Warpcast Developer Tools](https://warpcast.com/~/developers/mini-apps)
2. Enter your deployed URL
3. Generate the `accountAssociation` signature
4. Update `/.well-known/farcaster.json` in `server/routes.ts` with the real values from step 3
5. Your app will appear in the Warpcast Mini App store

---

## Tech stack

| Layer | Tech |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS v3, shadcn/ui |
| **Backend** | Express 5, SQLite (better-sqlite3), Drizzle ORM |
| **Farcaster** | `@farcaster/miniapp-sdk`, Neynar API |
| **Fonts** | Cabinet Grotesk + Satoshi (Fontshare) |
| **Game engine** | Pure React + requestAnimationFrame (no canvas) |

---

## Architecture

```
farleague/
├── client/
│   └── src/
│       ├── App.tsx              # Screen router (home → game → results)
│       ├── pages/
│       │   ├── HomePage.tsx     # Landing, daily info, global top 5
│       │   ├── GamePage.tsx     # Game engine + HUD
│       │   └── ResultsPage.tsx  # Score reveal + social leaderboard
│       └── lib/
│           ├── game.ts          # Target logic, scoring, combo system
│           └── farcaster.ts     # SDK init, share cast, demo fallback
├── server/
│   ├── routes.ts                # API: scores, leaderboard, Neynar, manifest
│   ├── storage.ts               # SQLite via Drizzle (sync driver)
│   └── index.ts                 # Express setup
└── shared/
    └── schema.ts                # Drizzle schema + Zod types
```

---

## API routes

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/scores` | Submit or update today's score |
| `GET` | `/api/scores/me?fid=X` | My score for today |
| `GET` | `/api/leaderboard/social/:fid` | Followers' scores (Neynar-powered) |
| `GET` | `/api/leaderboard/global` | Top 50 global scores today |
| `POST` | `/api/demo/seed` | Seed demo profiles (dev/demo only) |
| `GET` | `/.well-known/farcaster.json` | Farcaster Mini App manifest |

---

## Game scoring

| Action | Points |
|---|---|
| Tap early (< 30% of lifetime) | +4 |
| Tap mid (30–60%) | +2–3 |
| Tap late (> 60%) | +1 |
| Combo bonus (every 3 consecutive hits) | +1 per 3-streak |
| Miss (circle expires) | Combo reset |

---

## Roadmap

- [ ] **Onchain prize pools** — weekly USDC pot, top scorer in your network wins
- [ ] **Channel leagues** — compete within a specific Farcaster channel
- [ ] **Daily streak NFTs** — mint a badge for every 7-day play streak
- [ ] **Power-up casts** — cast a specific phrase to unlock a 60-second bonus round
- [ ] **Celo integration** — cross-chain prize pool using cUSD stablecoins

---

## Part of ViniApp

FarLeague is a template in the [ViniApp](https://github.com/viniapp) ecosystem — reusable Farcaster Mini App patterns for builders who want to ship fast.

---

## License

MIT — fork it, mod it, build on it.
