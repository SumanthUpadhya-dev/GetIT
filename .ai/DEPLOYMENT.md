# Deployment & Environment Setup (Phase 1)

> **Status:** Local development build only — **not deployed to production**.

## Environment Variables
Copy `.env.example` to `.env`:
- `VITE_SUPABASE_URL` — Supabase Project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase public publishable key (also supports `VITE_SUPABASE_ANON_KEY`)

Never place `SUPABASE_SERVICE_ROLE_KEY` in `.env` or any `VITE_` variable.

## Local Commands (Windows PowerShell)
Because `npm.ps1` may be restricted by local execution policy, use `npm.cmd`:
- Install: `npm.cmd install`
- Dev server: `npm.cmd run dev`
- Lint: `npm.cmd run lint`
- Tests: `npm.cmd test`
- Build: `npm.cmd run build`

## Production Deployment (Deferred)
Production Vercel deployment, custom domain, HTTPS, and production Supabase redirect URLs are deferred until Phase 1 SQL verification and later storefront/integration approvals.
