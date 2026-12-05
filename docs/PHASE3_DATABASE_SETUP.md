# GetIT — Phase 3 Staff Panel Database Migration Guide

> **Important:** `supabase_phase3_staff.sql` is an **additive** Phase 3 SQL script generated locally at project root. It does **not** replace `database_setup.sql` or `supabase_phase2_storefront.sql`, and has **not** been executed against live Supabase by the agent.

## 1. Execution Steps in Supabase SQL Editor

1. Ensure `database_setup.sql` (Phase 1) and `supabase_phase2_storefront.sql` (Phase 2) have already been executed in your Supabase project (`cipwalnxovnjulbryqpl`).
2. Open **SQL Editor** → **New query** in Supabase Dashboard.
3. Copy the entire contents of `supabase_phase3_staff.sql` and click **Run**.
4. Confirm execution succeeds without errors.

## 2. What `supabase_phase3_staff.sql` Adds & Hardens

- **Security Hardening:** Replaces `profiles_update_admin_only` so `customers.manage` can only update `account_type = 'customer'` rows (preventing `account_type` escalation), and scopes `admin_notifications` broadcasts so staff only see notifications addressed to them.
- **Granular Staff Permissions (12 new keys):** `orders.assign`, `shipments.view`, `shipments.update`, `inventory.request_adjustment`, `support.view`, `support.reply`, `support.assign`, `tasks.view_assigned`, `tasks.update_assigned`, `tasks.manage`, `reports.view_operational`, `activity.view_own`. *(No unapproved staff roles are auto-seeded.)*
- **Individual Overrides & Precedence (`user_permission_overrides`):** Updates `has_permission(text)` so: disabled account -> deny; `super_admin` -> allow; explicit `deny` -> deny; explicit `grant` -> allow; active role permission -> allow.
- **Additive Tables:** `user_permission_overrides`, `inventory_adjustment_requests`, `staff_tasks`, `support_tickets`, `support_ticket_messages`, plus `orders.assigned_staff_id`.
- **Hardened RPCs:** `manage_staff_account_status`, `manage_user_permission_override`, `staff_update_own_profile`, `assign_order_to_staff`, `submit_stock_adjustment_request`, `review_stock_adjustment_request`, `staff_update_task_status`, `staff_reply_support_ticket`, `staff_update_shipment`, `get_staff_operational_summary`.
