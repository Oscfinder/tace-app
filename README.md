# TACE Platform

Web platform for the **TACE Welfare Foundation**, a Nigerian charity that moves vulnerable children from school support to skilled, self-sufficient adulthood. One app serves five groups: admins, members and trustees, sponsors, mentors, and beneficiaries. It also has the public site (about, programmes, stories, donate, contact) and the child application form.

## Stack

- Next.js (App Router) and React, TypeScript, Tailwind CSS, shadcn/ui
- Supabase (Postgres with row-level security, Auth, Storage)
- Resend (email), Termii (SMS), Gemini (career discovery narrative)
- Sentry (optional error tracking), Vercel hosting, cPanel cron for scheduled jobs
- Playwright and axe for end-to-end and accessibility checks

This Next.js version has breaking changes. Read `node_modules/next/dist/docs/` before changing framework-level code (see `AGENTS.md`).

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

Apply the SQL in `supabase/migrations/` (in order) to your Supabase project first.

| Command | What it does |
|---|---|
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm test` | Unit, database and RLS audit tests (the last two need a test Supabase project) |
| `npm run e2e:build` then `npm run e2e` | Playwright checks against a fake Supabase (see `e2e/README.md`) |

## Environment variables

Set in `.env.local` locally and in Vercel for production. Values are never committed.

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SITE_URL`
- `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`
- `TERMII_API_KEY`
- `GEMINI_API_KEY`, `GEMINI_MODEL`, `CAREER_DEBUG_LOG`
- `NEXT_PUBLIC_BANK_ACCOUNT_NUMBER`, `NEXT_PUBLIC_BANK_NAME`, `NEXT_PUBLIC_BANK_ACCOUNT_NAME`
- `IP_HASH_SALT`
- `ADMIN_MFA_REQUIRED`
- `CRON_SECRET`
- `SENTRY_DSN`

`.env.example` explains each one.

## Docs

- [Runbook](docs/RUNBOOK.md): operating, backups, incidents
- [Launch checklist](docs/LAUNCH_CHECKLIST.md): what must be done before going live
- Also in `docs/`: `CRON_SETUP.md`, `EMAIL_SETUP.md`, `DATA_PROTECTION.md`, `SECURITY_AUDIT_5B.md`, and the phase plans
