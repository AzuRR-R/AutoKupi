# Documentation Index — AutoPlac / OLX2

> Start here. This index lists all canonical documentation for the project.
> For archived session notes and historical implementation docs, see [`docs/archive/`](archive/).

---

## 🚀 Getting Started

| Document | Description |
|----------|-------------|
| [`../README.md`](../README.md) | Project overview, tech stack, features |
| [`SETUP.md`](SETUP.md) | **Complete setup guide** — Node.js, env vars, Supabase, FFmpeg, Facebook, first admin |
| [`ENV_SETUP_GUIDE.md`](ENV_SETUP_GUIDE.md) | Step-by-step `.env.local` configuration with screenshots and validation |

---

## 🗄️ Database & Storage

| Document | Description |
|----------|-------------|
| [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md) | Create Supabase project, run migrations, configure auth, create admin user |
| [`SUPABASE_STORAGE_SETUP.md`](SUPABASE_STORAGE_SETUP.md) | Set up `car-images` storage bucket, policies, file conventions |
| [`VIDEO_STORAGE_SETUP.md`](VIDEO_STORAGE_SETUP.md) | Set up `car-videos` storage bucket, policies, monitoring queries |

---

## 🔐 Authentication

| Document | Description |
|----------|-------------|
| [`AUTHENTICATION_GUIDE.md`](AUTHENTICATION_GUIDE.md) | Full auth guide — login, password reset, setup page, protected routes, API reference |

---

## ⚙️ Operations

| Document | Description |
|----------|-------------|
| [`OPERATIONS.md`](OPERATIONS.md) | API endpoints, cron jobs, health check, social publishing flow, monitoring, troubleshooting |

---

## 📋 Project Management

| Document | Description |
|----------|-------------|
| [`TODO.md`](TODO.md) | Open tasks and future enhancements |
| [`CHANGELOG.md`](CHANGELOG.md) | Full history of implemented phases and features |

---

## 🗃️ Archive

Old session notes, implementation summaries, and fix logs are preserved in [`docs/archive/`](archive/).
Each file has an `ARCHIVED` header pointing to the relevant canonical document.

**Archive categories:**
- `PHASE_*.md` — Phase completion notes → see [`CHANGELOG.md`](CHANGELOG.md)
- `FACEBOOK_*.md` — Facebook implementation notes → see [`SETUP.md`](SETUP.md) + [`OPERATIONS.md`](OPERATIONS.md)
- `VIDEO_*.md` — Video fix notes → see [`VIDEO_STORAGE_SETUP.md`](VIDEO_STORAGE_SETUP.md)
- `*_SETUP.md`, `*_INSTRUCTIONS.md` — Setup guides → see [`SETUP.md`](SETUP.md)
- `*_SUMMARY.md`, `*_COMPLETE.md` — Feature completion notes → see [`CHANGELOG.md`](CHANGELOG.md)

---

## 📁 Source Layout (quick reference)

```
OLX2/
├── README.md              ← project overview
├── TODO.md                ← tracking file (points to docs/TODO.md)
├── app/                   ← Next.js App Router pages & API routes
│   ├── page.tsx           ← marketplace homepage
│   ├── post/              ← public ad posting wizard
│   ├── admin/             ← admin dashboard (protected)
│   ├── api/               ← API routes (cron, meta, phone, health)
│   └── ...
├── components/            ← React components
├── lib/                   ← business logic (db, social, storage, video)
├── db/
│   ├── schema.sql         ← full DB schema reference
│   └── migrations/        ← numbered SQL migrations (001–008)
├── types/                 ← TypeScript types (car.ts, database.ts)
├── docs/                  ← canonical documentation ← YOU ARE HERE
│   ├── index.md           ← this file
│   ├── SETUP.md
│   ├── OPERATIONS.md
│   ├── TODO.md
│   ├── CHANGELOG.md
│   ├── AUTHENTICATION_GUIDE.md
│   ├── ENV_SETUP_GUIDE.md
│   ├── SUPABASE_SETUP.md
│   ├── SUPABASE_STORAGE_SETUP.md
│   ├── VIDEO_STORAGE_SETUP.md
│   └── archive/           ← archived session notes (52 files)
└── public/                ← static assets
