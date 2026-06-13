# Allo FIFA

A real-time football prediction platform for the **2026 FIFA World Cup**. Predict match results, goalscorers, assists, clean sheets, and tournament outcomes — then compete on the global leaderboard.

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)

## Features

- **Google OAuth** — One-click sign-up/login with username onboarding
- **Match Predictions** — Winner, exact score, goalscorers, assists, clean sheet GK
- **30-Minute Lock** — Predictions auto-lock 30 minutes before kickoff
- **Tournament Predictions** — Group qualifiers through to finalists
- **Automated Scoring** — Post-match point calculation via Inngest jobs
- **Live Leaderboard** — Real-time rankings with podium display
- **API-Football Integration** — Live scores and events sync (optional)

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS |
| Backend | Next.js Route Handlers, Auth.js v5 |
| Database | PostgreSQL + Drizzle ORM |
| Jobs | Inngest (cron + event-driven scoring) |
| Auth | Google OAuth via Auth.js |

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16 (local, [Neon](https://neon.tech), or [Supabase](https://supabase.com))
- Google OAuth credentials ([Google Cloud Console](https://console.cloud.google.com))

### 1. Clone & Install

```bash
cd "Allo FIFA"
npm install
```

### 2. Environment Variables

```bash
cp .env.example .env
```

Fill in your `.env`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/allo_fifa
AUTH_SECRET=your-secret-here        # openssl rand -base64 32
AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
```

### 3. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials
2. Create an OAuth 2.0 Client ID (Web application)
3. Add authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Copy Client ID and Secret to `.env`

### 4. Database Setup

```bash
# Push schema to database
npm run db:push

# Seed with 48 teams, groups, and sample matches
npm run db:seed
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 6. Background Jobs (Optional)

For automated scoring and live sync, set up [Inngest](https://inngest.com):

```bash
npx inngest-cli@latest dev
```

## Scoring Rules

| Prediction | Points |
|-----------|--------|
| Correct Match Winner | 1 |
| Correct Goalscorer (each) | 2 |
| Correct Assist Provider (each) | 2 |
| Correct GK Clean Sheet | 2 |
| Exact Match Score | 3 |
| Group Stage Qualifier | 1 |
| Round of 16 Qualifier | 2 |
| Quarter-Final Qualifier | 2 |
| Semi-Final Qualifier | 3 |
| Finalist | 5 |

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (app)/              # Authenticated routes
│   ├── api/                # API route handlers
│   └── login/              # Auth pages
├── components/
│   ├── auth/               # Google sign-in, username form
│   ├── layout/             # Header, footer
│   ├── matches/            # Match cards, timeline
│   ├── predictions/        # Prediction forms
│   ├── leaderboard/        # Rankings table
│   └── ui/                 # shadcn-style primitives
├── db/
│   ├── schema.ts           # Drizzle schema (all tables)
│   └── index.ts            # Database client
├── inngest/                # Background job definitions
├── lib/                    # Auth, scoring, queries, utils
└── scripts/
    └── seed.ts             # Database seeder
```

## API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/auth/[...nextauth]` | Google OAuth |
| POST | `/api/users/username` | Set username |
| GET | `/api/users/me` | Current user stats |
| GET | `/api/matches` | List fixtures |
| GET | `/api/matches/:id` | Match detail |
| PUT | `/api/predictions/match/:id` | Submit/edit prediction |
| PUT | `/api/predictions/tournament` | Tournament picks |
| GET | `/api/leaderboard` | Rankings |
| GET | `/api/teams` | Teams & players |

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import in [Vercel](https://vercel.com)
3. Add environment variables
4. Connect PostgreSQL (Neon/Supabase)
5. Deploy

### Inngest Production

Set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in production env.

## License

MIT
