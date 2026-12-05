# Development Rules (Phase 1)

1. **Source-of-Truth Hierarchy:** Owner decisions > `ref/` docs > inspected code/`database_setup.sql` > `.ai/` docs > labelled recommendations.
2. **Scope Discipline:** Respect phase boundaries across Phase 1 (Admin Panel `/admin/*`), Phase 2 (Customer Storefront `/`), and Phase 3 (Staff Portal `/staff/*` + Admin governance). Keep out-of-scope features deferred (vendor portal, payment gateway, courier APIs, live GST invoices, HR/payroll/rankings, 3D viewer, AI recommendations).
3. **Database & Security:**
   - Never run `database_setup.sql` against the owner's Supabase project or claim it was executed.
   - Never expose `service_role` keys or secrets in client code or `VITE_*` variables.
   - Enforce RBAC in PostgreSQL RLS & `SECURITY DEFINER` RPCs; never trust client-supplied roles or totals.
   - Store all money in integer paise (`INR`), never floating-point authority.
   - Never seed super_admin Auth users, passwords, or invented GST rates.
4. **UI & UX:**
   - Follow Modern Athletic Premium tokens (`#FCFBF8`, `#EFE9DD`, `#171613`, `#D99A24`, `#356FC5`, `Manrope`).
   - Every module reads/writes real Supabase data; show honest empty states and explicit errors (never `alert()` or fake local-only saves).
   - Maintain semantic HTML, keyboard focus, labels, reduced-motion support, and mobile responsiveness.
5. **Documentation:** Keep `.ai/` files synchronized with code, `database_setup.sql`, and actual verified test/build results.
