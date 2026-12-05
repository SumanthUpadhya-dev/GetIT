# Deployment & Environment Setup

> **Hosting:** Vercel (`vercel.json`) connected to GitHub `main`, with Supabase as the managed backend.

## Environment Variables
Copy `.env.example` to `.env` for local runs, and set the same public variables in **Vercel → Project Settings → Environment Variables** (`Production`, `Preview`, and `Development`):
- `VITE_SUPABASE_URL` — Supabase Project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase public publishable key (also supports `VITE_SUPABASE_ANON_KEY`)

Never place `SUPABASE_SERVICE_ROLE_KEY` in `.env`, Vercel, or any `VITE_` variable.

## Vercel Routing & Caching (`vercel.json`)
- Uses SPA fallback rewrite `"/((?!assets/|.*\\..*).*)" -> "/index.html"` so deep routes (`/admin/*`, `/staff/*`, `/shop`, `/products/:slug`, `/account/*`, `/cart`, `/checkout`) serve `index.html` instead of returning `404`.
- Caches hashed `/assets/*` files immutably (`max-age=31536000, immutable`) and marks `/index.html` `no-cache`.

## Local Commands (Windows PowerShell)
Because `npm.ps1` may be restricted by local execution policy, use `npm.cmd`:
- Install: `npm.cmd install`
- Dev server: `npm.cmd run dev`
- Lint: `npm.cmd run lint`
- Tests: `npm.cmd test`
- Build: `npm.cmd run build`
