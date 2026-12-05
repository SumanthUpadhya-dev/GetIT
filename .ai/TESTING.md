# Testing & Verification Record

## Automated Checks Run (2026-12-04 — Phase 3 Final)

1. **`npm.cmd run lint`** (`eslint src`)
   - **Result:** Passed (0 errors, 0 warnings).

2. **`npm.cmd test`** (`vitest run`)
   - **Result:** Passed (`5` test files, `21` tests passed in `18.12s`).
   - `src/test/money.test.js` (7 tests)
   - `src/test/modal.test.jsx` (1 test — Modal focus stability)
   - `src/test/app.test.jsx` (3 tests — `EnvMissingView`, `AccessDeniedView`, `StatusBadge`)
   - `src/test/storefront.test.jsx` (2 tests — `ProductCard` authoritative INR pricing/discount & out-of-stock state)
   - `src/test/staff.test.jsx` (8 tests — `evaluateEffectivePermissions`, `StaffLayout` nav filtering + Admin switch, and `createStaffUserAccount` duplicate guard + signup/role promotion)

3. **`npm.cmd run build`** (`vite build`)
   - **Result:** Passed (`vite v6.4.6`, 1719 modules transformed, built in `1.79s`, main entry `478.98 kB` / `137.68 kB` gzip with lazy route chunks).

4. **Static SQL Cross-Check (`database_setup.sql` + `supabase_phase2_storefront.sql` + `supabase_phase3_staff.sql` vs `src/`)**
   - Verified `20/20` RPCs called via `.rpc('...')` in `src/` exist in SQL.
   - Verified `39/39` tables queried via `.from('...')` in `src/` exist in SQL.

## Next Live Verification (After Owner SQL Execution `shows success`)
- Start the app with `npm.cmd run dev` and perform live end-to-end verification across `/staff/login`, `/admin/*` access denial for staff accounts, override-based permission changes, order assignment, maker-checker stock adjustment requests, tasks, support tickets, and shipment handoffs.
