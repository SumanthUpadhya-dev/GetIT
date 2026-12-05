# GetIT — Manual Supabase Database Setup Guide (Phase 1)

> **Important:** `database_setup.sql` has been generated locally at the project root, **not** executed against any Supabase project. Follow the steps below manually in your intended Supabase project.

## 1. Prerequisites

- An active Supabase project created by the project owner.
- Access to the Supabase Dashboard (SQL Editor, Table Editor, Authentication, Storage).
- Local `.env` configured with **public** frontend values only (`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, or `VITE_SUPABASE_ANON_KEY`). Never put `service_role` keys in `.env` or browser code.

## 2. Step-by-Step SQL Execution

1. Open the **intended** Supabase project in your browser.
2. Go to **SQL Editor** -> **New query**.
3. Open `database_setup.sql` from the GetIT project root locally and copy the entire script.
4. Review the script carefully before executing.
5. Paste into the SQL Editor and click **Run**.
6. Read the **full execution result**:
   - If any error occurs, **stop immediately** and capture the exact error message. Do not blindly rerun destructive commands or delete objects.
7. Run the **Section 27 verification queries** at the bottom of `database_setup.sql` (or run them in a separate SQL Editor tab) and verify:
   - All `public` tables exist and show `rowsecurity = true`.
   - All expected enums, indexes, functions, triggers, and RLS policies are present.
   - `roles` contains `super_admin` linked to 26 `permissions` in `role_permissions`.
   - `existing_super_admin_assignments` is `0`.
   - `store_settings` has the default `GetIT` row with `gst_registration_status = 'unconfigured'`.
   - `tax_codes` and `tax_rates` have `0` rows (no invented GST rates).
   - Storage buckets `product-images`, `brand-assets`, `category-images`, and `homepage-banners` exist.

## 3. Manual Dashboard Configuration (Separate from SQL)

1. **Create First Admin Auth User:**
   - Go to **Authentication** -> **Users** -> **Add user** -> **Create new user**.
   - Enter your admin email and a strong password (check **Auto Confirm User**).
   - Copy the created user's **UUID**.
2. **Bootstrap `super_admin` Role:**
   - Go back to **SQL Editor**, copy the commented block from **Section 26** of `database_setup.sql`, replace `'00000000-0000-0000-0000-000000000000'` with your copied Auth UUID, and execute it **once**.
3. **Verify Authentication & Storage Settings:**
   - Check **Authentication** -> **Providers** (Email enabled; public sign-up can be disabled if only admin-managed invites/accounts are desired for now).
   - Check **Authentication** -> **URL Configuration** (Site URL / Redirect URLs for local dev e.g. `http://localhost:5173`).
   - Check **Storage** -> **Buckets** and **Policies** to verify the 4 buckets and admin-only write policies.
4. **Configure Local `.env`:**
   - Copy `.env.example` to `.env`.
   - Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from **Project Settings** -> **API** (already configured if provided).
5. **Test Sign-In:**
   - Start the Vite app (`npm.cmd run dev`) and sign in at `/login` using the bootstrapped admin account.

## 4. Separation of Responsibilities

| Category | Handled by |
|---|---|
| Tables, constraints, indexes, triggers, RPCs, RLS, Storage buckets/policies, role/permission seeds | `database_setup.sql` |
| Project creation, Auth user creation, first `super_admin` UUID assignment, Site URL/redirect settings | Manual Supabase Dashboard steps |
| Business GSTIN, HSN codes, CGST/SGST/IGST rates, store address, shipping fees, COD rules | Owner input in Admin Panel after tax/policy validation |
| Payment gateway, live courier APIs, customer storefront, staff workspace, vendor portal | Future phases (out of Phase 1 scope) |
