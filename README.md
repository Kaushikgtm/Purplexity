# purplexity

A Perplexity-style AI search app — ask a question, get a streaming LLM answer grounded in fresh web search results, with follow-ups and source citations.

## Stack

**Backend** (`backend/`)
- Express + TypeScript
- Prisma ORM + PostgreSQL (via Supabase)
- Supabase Auth (token verification middleware)
- [Tavily](https://tavily.com) for web search
- [Groq](https://groq.com) (Llama 3.3 70B) for LLM inference, via the Vercel AI SDK

**Frontend** (`frontend/`)
- React 19 + TypeScript
- Vite
- Tailwind CSS v4 + shadcn/ui
- Supabase Auth (Google + GitHub OAuth)
- React Router v7

## Features

- Sign in with Google or GitHub
- Ask a question → streamed answer with `<ANSWER>` body and `<FOLLOW_UPS>` suggestions
- Web search results stuffed into the prompt so answers cite real sources
- Conversation history persisted per user in Postgres
- Follow-up questions that carry the full conversation context
- Dark UI by default

## Project layout

```
purplexity/
├── backend/                # Express API (port 3005)
│   ├── prisma/             # Prisma schema + migrations
│   └── src/
│       ├── index.ts        # Routes
│       ├── middleware.ts   # Supabase auth + user upsert
│       ├── client.ts       # Supabase admin client
│       └── db.ts           # Shared Prisma client
└── frontend/               # Vite + React (port 5173)
    └── src/
        ├── pages/          # Home, Conversation, Auth
        ├── components/     # Sidebar, Layout, SearchBox, Sources, RequireAuth
        ├── hooks/          # useAuth
        └── lib/            # api.ts (streaming helpers), client.ts (Supabase)
```

## Setup

### Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) project (free tier is fine)
- A [Tavily](https://tavily.com) API key
- A [Groq](https://groq.com) API key

### 1. Backend

```powershell
cd backend
npm install
```

Create `backend/.env`:

```
TAVILY_API_KEY=tvly-...
GROQ_API_KEY=gsk_...
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/postgres"
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_API_SECRET=sb_secret_...
GITHUB_OAUTH_CLIENT_ID=...
GITHUB_OAUTH_SECRET=...
```

Run the database migration:

```powershell
npm run prisma:migrate -- --name init
```

Start the server (auto-restart on save):

```powershell
npm run dev
```

The API runs on `http://localhost:3005`.

### 2. Frontend

```powershell
cd frontend
npm install
```

Create `frontend/.env.local`:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Start the dev server:

```powershell
npm run dev
```

The app runs on `http://localhost:5173`.

### 3. Supabase configuration

In your Supabase project dashboard:
- **Authentication → Providers** → enable Google and GitHub, paste the OAuth client id + secret for each
- **Authentication → URL Configuration → Redirect URLs** → add `http://localhost:5173/`

## API endpoints

All endpoints (except `OPTIONS`) require an `Authorization: Bearer <supabase-jwt>` header.

| Method | Path | Body | Returns |
|---|---|---|---|
| `POST` | `/askpurplexity` | `{ query }` | streaming text → `_____SOURCE____\n` → sources JSON. New conversation id in `X-Conversation-Id` response header. |
| `POST` | `/askpurplexity/follow_up` | `{ conversationId, query }` | same streaming format, continues an existing conversation |
| `GET` | `/conversations` | — | list of the user's conversations |
| `GET` | `/conversations/:id` | — | one conversation with all its messages |

## Notes

- The middleware does a Prisma `upsert` on `User` keyed by Supabase user id, so the first authenticated request from a new user automatically provisions a row.
- Source URLs from Tavily are sent live during streaming but are NOT persisted in the database — so when reopening an old conversation, sources won't reappear.
