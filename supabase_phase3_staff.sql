-- ============================================================================
-- GetIT — Phase 3 Staff Panel & Security Hardening Additive SQL Script
-- ============================================================================
-- File: supabase_phase3_staff.sql
-- Purpose: Hardens profiles RLS against cross-account privilege escalation,
--          adds individual permission overrides with explicit deny precedence,
--          adds staff tasks, inventory adjustment requests, support tickets,
--          order assignment, shipment update RPCs, and operational reporting.
--
-- IMPORTANT EXECUTION NOTES:
-- 1. Execute database_setup.sql (Phase 1) and supabase_phase2_storefront.sql
--    (Phase 2) FIRST.
-- 2. Execute manually in Supabase SQL Editor. Non-destructive & rerunnable.
-- 3. Does NOT seed unapproved staff roles or staff Auth users.
-- ============================================================================


-- ============================================================================
-- SECTION 1: EXPAND PERMISSION CATALOGUE (IDEMPOTENT)
-- ============================================================================
INSERT INTO public.permissions (key, module, description)
VALUES
  ('orders.assign', 'Sales', 'Assign or reassign orders to operational staff'),
  ('shipments.view', 'Operations', 'View order shipment and tracking metadata'),
  ('shipments.update', 'Operations', 'Record packing, dispatch and tracking references'),
  ('inventory.request_adjustment', 'Inventory', 'Submit stock adjustment requests for admin approval'),
  ('support.view', 'Support', 'View assigned customer support tickets and limited context'),
  ('support.reply', 'Support', 'Reply to customer support tickets and add internal notes'),
  ('support.assign', 'Support', 'Assign or escalate customer support tickets'),
  ('tasks.view_assigned', 'Tasks', 'View tasks assigned to self'),
  ('tasks.update_assigned', 'Tasks', 'Accept, start, complete or escalate assigned tasks'),
  ('tasks.manage', 'Tasks', 'Create, assign and review staff tasks'),
  ('reports.view_operational', 'Reports', 'View non-financial operational workload summaries'),
  ('activity.view_own', 'Operations', 'View own staff activity history')
ON CONFLICT (key) DO NOTHING;

-- Ensure super_admin automatically holds all seeded permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.key = 'super_admin'
ON CONFLICT DO NOTHING;


-- ============================================================================
-- SECTION 2: INDIVIDUAL PERMISSION OVERRIDES & PRECEDENCE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_permission_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  effect text NOT NULL CHECK (effect IN ('grant', 'deny')),
  reason text,
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT user_permission_overrides_unique UNIQUE (user_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_user_perm_overrides_user ON public.user_permission_overrides(user_id);

-- Precedence:
-- 1. Inactive or non-admin/staff profile -> FALSE
-- 2. super_admin -> TRUE
-- 3. Explicit 'deny' override -> FALSE
-- 4. Explicit 'grant' override -> TRUE
-- 5. Active role_permissions grant -> TRUE
CREATE OR REPLACE FUNCTION public.has_permission(p_permission_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.account_type IN ('admin', 'staff')
    ) THEN false
    WHEN public.is_super_admin() THEN true
    WHEN EXISTS (
      SELECT 1
      FROM public.user_permission_overrides upo
      JOIN public.permissions perm ON perm.id = upo.permission_id
      WHERE upo.user_id = auth.uid()
        AND perm.key = p_permission_key
        AND upo.effect = 'deny'
    ) THEN false
    WHEN EXISTS (
      SELECT 1
      FROM public.user_permission_overrides upo
      JOIN public.permissions perm ON perm.id = upo.permission_id
      WHERE upo.user_id = auth.uid()
        AND perm.key = p_permission_key
        AND upo.effect = 'grant'
    ) THEN true
    ELSE EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      JOIN public.roles r ON r.id = ur.role_id
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm ON perm.id = rp.permission_id
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.account_type IN ('admin', 'staff')
        AND ur.is_active = true
        AND r.is_active = true
        AND perm.key = p_permission_key
    )
  END;
$$;


-- ============================================================================
-- SECTION 3: ORDER ASSIGNMENT, INVENTORY REQUESTS, TASKS & SUPPORT TABLES
-- ============================================================================
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS assigned_staff_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_orders_assigned_staff ON public.orders(assigned_staff_id);

CREATE TABLE IF NOT EXISTS public.inventory_adjustment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  quantity_delta integer NOT NULL CHECK (quantity_delta <> 0),
  movement_type public.inventory_movement_type NOT NULL,
  reason text NOT NULL CHECK (length(trim(reason)) >= 3),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_inv_adj_req_status ON public.inventory_adjustment_requests(status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  assigned_to uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  related_entity_type text,
  related_entity_id uuid,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'escalated', 'cancelled')),
  due_at timestamptz,
  completion_note text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_staff_tasks_assigned ON public.staff_tasks(assigned_to, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'awaiting_customer', 'resolved', 'escalated', 'closed')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT support_tickets_number_unique UNIQUE (ticket_number)
);

CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_role text NOT NULL CHECK (sender_role IN ('customer', 'staff', 'admin')),
  is_internal_note boolean NOT NULL DEFAULT false,
  message text NOT NULL CHECK (length(trim(message)) > 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned ON public.support_tickets(assigned_to, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_customer ON public.support_tickets(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_msgs_ticket ON public.support_ticket_messages(ticket_id, created_at ASC);


-- ============================================================================
-- SECTION 4: UPDATED_AT TRIGGERS FOR PHASE 3 TABLES
-- ============================================================================
DO $$
DECLARE
  v_tbl text;
  v_tables text[] := ARRAY[
    'user_permission_overrides',
    'inventory_adjustment_requests',
    'staff_tasks',
    'support_tickets'
  ];
BEGIN
  FOREACH v_tbl IN ARRAY v_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', v_tbl, v_tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      v_tbl, v_tbl
    );
  END LOOP;
END $$;


-- ============================================================================
-- SECTION 5: RLS HARDENING & PHASE 3 POLICIES
-- ============================================================================
ALTER TABLE public.user_permission_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_adjustment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

-- 5.1 Harden profiles UPDATE policy: customers.manage can ONLY update customer rows & cannot escalate account_type
DROP POLICY IF EXISTS profiles_update_admin_only ON public.profiles;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='profiles_update_customer_status_only') THEN
    CREATE POLICY profiles_update_customer_status_only ON public.profiles FOR UPDATE TO authenticated
      USING (public.has_permission('customers.manage') AND account_type = 'customer')
      WITH CHECK (public.has_permission('customers.manage') AND account_type = 'customer');
  END IF;
END $$;

-- 5.2 Harden admin_notifications SELECT/UPDATE so staff only see notifications addressed to them (admins see broadcasts too)
DROP POLICY IF EXISTS admin_notifications_select_admin ON public.admin_notifications;
DROP POLICY IF EXISTS admin_notifications_update_read ON public.admin_notifications;
DROP POLICY IF EXISTS admin_notifications_select_scoped ON public.admin_notifications;
DROP POLICY IF EXISTS admin_notifications_update_scoped ON public.admin_notifications;
DO $$ BEGIN
  CREATE POLICY admin_notifications_select_scoped ON public.admin_notifications FOR SELECT TO authenticated
    USING (
      (recipient_user_id = auth.uid() AND public.is_active_admin_or_staff())
      OR (
        recipient_user_id IS NULL
        AND public.has_permission('notifications.view')
        AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.account_type = 'admin' AND p.is_active = true)
      )
    );

  CREATE POLICY admin_notifications_update_scoped ON public.admin_notifications FOR UPDATE TO authenticated
    USING (
      (recipient_user_id = auth.uid() AND public.is_active_admin_or_staff())
      OR (
        recipient_user_id IS NULL
        AND public.has_permission('notifications.view')
        AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.account_type = 'admin' AND p.is_active = true)
      )
    )
    WITH CHECK (
      (recipient_user_id = auth.uid() AND public.is_active_admin_or_staff())
      OR (
        recipient_user_id IS NULL
        AND public.has_permission('notifications.view')
        AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.account_type = 'admin' AND p.is_active = true)
      )
    );
END $$;

-- 5.3 Allow staff to view their own activity logs (`activity.view_own`) without exposing team/admin logs
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='activity_logs' AND policyname='activity_logs_select_own_staff') THEN
    CREATE POLICY activity_logs_select_own_staff ON public.activity_logs FOR SELECT TO authenticated
      USING (actor_id = auth.uid() AND public.has_permission('activity.view_own'));
  END IF;
END $$;

-- 5.4 Individual permission overrides RLS
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_permission_overrides' AND policyname='user_perm_overrides_select') THEN
    CREATE POLICY user_perm_overrides_select ON public.user_permission_overrides FOR SELECT TO authenticated
      USING (user_id = auth.uid() OR public.has_permission('staff.manage') OR public.has_permission('roles.manage'));
  END IF;
END $$;

-- 5.5 Shipments select for shipments.view
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='shipments' AND policyname='shipments_select_staff') THEN
    CREATE POLICY shipments_select_staff ON public.shipments FOR SELECT TO authenticated
      USING (public.has_permission('shipments.view'));
  END IF;
END $$;

-- 5.6 Inventory adjustment requests RLS
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='inventory_adjustment_requests' AND policyname='inv_adj_req_select') THEN
    CREATE POLICY inv_adj_req_select ON public.inventory_adjustment_requests FOR SELECT TO authenticated
      USING (
        public.has_permission('inventory.adjust')
        OR (requested_by = auth.uid() AND public.has_permission('inventory.request_adjustment'))
      );
  END IF;
END $$;

-- 5.7 Staff tasks RLS
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='staff_tasks' AND policyname='staff_tasks_select') THEN
    CREATE POLICY staff_tasks_select ON public.staff_tasks FOR SELECT TO authenticated
      USING (
        public.has_permission('tasks.manage')
        OR (assigned_to = auth.uid() AND public.has_permission('tasks.view_assigned'))
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='staff_tasks' AND policyname='staff_tasks_admin_write') THEN
    CREATE POLICY staff_tasks_admin_write ON public.staff_tasks FOR ALL TO authenticated
      USING (public.has_permission('tasks.manage'))
      WITH CHECK (public.has_permission('tasks.manage'));
  END IF;
END $$;

-- 5.8 Support tickets & messages RLS
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='support_tickets' AND policyname='support_tickets_select') THEN
    CREATE POLICY support_tickets_select ON public.support_tickets FOR SELECT TO authenticated
      USING (
        customer_id = auth.uid()
        OR public.has_permission('support.assign')
        OR (public.has_permission('support.view') AND (assigned_to = auth.uid() OR assigned_to IS NULL))
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='support_tickets' AND policyname='support_tickets_customer_insert') THEN
    CREATE POLICY support_tickets_customer_insert ON public.support_tickets FOR INSERT TO authenticated
      WITH CHECK (customer_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='support_ticket_messages' AND policyname='support_msgs_select') THEN
    CREATE POLICY support_msgs_select ON public.support_ticket_messages FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.support_tickets st
          WHERE st.id = ticket_id
            AND (
              (st.customer_id = auth.uid() AND is_internal_note = false)
              OR public.has_permission('support.assign')
              OR (public.has_permission('support.view') AND (st.assigned_to = auth.uid() OR st.assigned_to IS NULL))
            )
        )
      );
  END IF;
END $$;


-- ============================================================================
-- SECTION 6: HARDENED STAFF & ADMIN SECURITY DEFINER RPCS
-- ============================================================================

-- 6.1 Safe Staff Account Activation/Suspension (blocks self-suspension & last super_admin deactivation)
CREATE OR REPLACE FUNCTION public.manage_staff_account_status(
  p_target_user_id uuid,
  p_is_active boolean,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target public.profiles%ROWTYPE;
  v_super_count integer;
BEGIN
  IF NOT public.has_permission('staff.manage') THEN
    RAISE EXCEPTION 'Forbidden: staff.manage permission required.';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_target_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target account not found.';
  END IF;

  IF p_target_user_id = auth.uid() AND p_is_active = false THEN
    RAISE EXCEPTION 'You cannot suspend or deactivate your own active account.';
  END IF;

  IF v_target.account_type = 'admin' AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only an active super_admin may change the status of an admin account.';
  END IF;

  IF p_is_active = false THEN
    SELECT count(*) INTO v_super_count
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE r.key = 'super_admin'
      AND ur.is_active = true
      AND p.is_active = true
      AND p.id <> p_target_user_id;

    IF v_super_count = 0 AND EXISTS (
      SELECT 1 FROM public.user_roles ur JOIN public.roles r ON r.id = ur.role_id
      WHERE ur.user_id = p_target_user_id AND r.key = 'super_admin' AND ur.is_active = true
    ) THEN
      RAISE EXCEPTION 'Cannot deactivate the last active super_admin account.';
    END IF;
  END IF;

  UPDATE public.profiles
  SET is_active = p_is_active,
      updated_at = timezone('utc', now())
  WHERE id = p_target_user_id;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    CASE WHEN p_is_active THEN 'staff.activated' ELSE 'staff.suspended' END,
    'profile',
    p_target_user_id,
    format('%s account %s', CASE WHEN p_is_active THEN 'Activated' ELSE 'Suspended' END, v_target.email),
    jsonb_build_object('is_active', p_is_active, 'reason', p_reason)
  );
END;
$$;

-- 6.2 Manage individual permission override (grant/deny/clear)
CREATE OR REPLACE FUNCTION public.manage_user_permission_override(
  p_target_user_id uuid,
  p_permission_id uuid,
  p_effect text,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_perm_key text;
BEGIN
  IF NOT (public.has_permission('staff.manage') AND public.has_permission('roles.manage')) THEN
    RAISE EXCEPTION 'Forbidden: both staff.manage and roles.manage permissions are required.';
  END IF;

  IF p_target_user_id = auth.uid() AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Users cannot modify their own permission overrides.';
  END IF;

  SELECT key INTO v_perm_key FROM public.permissions WHERE id = p_permission_id;
  IF v_perm_key IS NULL THEN
    RAISE EXCEPTION 'Permission not found.';
  END IF;

  IF p_effect = 'clear' OR p_effect IS NULL THEN
    DELETE FROM public.user_permission_overrides
    WHERE user_id = p_target_user_id AND permission_id = p_permission_id;
  ELSIF p_effect IN ('grant', 'deny') THEN
    INSERT INTO public.user_permission_overrides (user_id, permission_id, effect, reason, granted_by)
    VALUES (p_target_user_id, p_permission_id, p_effect, p_reason, auth.uid())
    ON CONFLICT (user_id, permission_id) DO UPDATE
    SET effect = EXCLUDED.effect,
        reason = EXCLUDED.reason,
        granted_by = auth.uid(),
        updated_at = timezone('utc', now());
  ELSE
    RAISE EXCEPTION 'Invalid override effect: %.', p_effect;
  END IF;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'staff.permission_override_changed',
    'profile',
    p_target_user_id,
    format('Set permission override %s -> %s', v_perm_key, COALESCE(p_effect, 'clear')),
    jsonb_build_object('permission_key', v_perm_key, 'effect', p_effect, 'reason', p_reason)
  );
END;
$$;

-- 6.3 Staff self-profile update (name & phone only; role/status locked)
CREATE OR REPLACE FUNCTION public.staff_update_own_profile(
  p_full_name text,
  p_phone text DEFAULT NULL
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.profiles%ROWTYPE;
BEGIN
  IF NOT public.is_active_admin_or_staff() THEN
    RAISE EXCEPTION 'Forbidden: active staff or admin session required.';
  END IF;

  UPDATE public.profiles
  SET full_name = COALESCE(trim(p_full_name), ''),
      phone = NULLIF(trim(COALESCE(p_phone, '')), ''),
      updated_at = timezone('utc', now())
  WHERE id = auth.uid()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- 6.4 Assign order to staff member + notify assignee
CREATE OR REPLACE FUNCTION public.assign_order_to_staff(
  p_order_id uuid,
  p_staff_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_staff_email text;
BEGIN
  IF NOT public.has_permission('orders.assign') THEN
    RAISE EXCEPTION 'Forbidden: orders.assign permission required.';
  END IF;

  IF p_staff_id IS NOT NULL THEN
    SELECT email INTO v_staff_email
    FROM public.profiles
    WHERE id = p_staff_id AND account_type IN ('admin', 'staff') AND is_active = true;
    IF v_staff_email IS NULL THEN
      RAISE EXCEPTION 'Assignee must be an active staff or admin account.';
    END IF;
  END IF;

  UPDATE public.orders
  SET assigned_staff_id = p_staff_id,
      updated_at = timezone('utc', now())
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'order.assigned',
    'order',
    p_order_id,
    format('Assigned order %s to %s', v_order.order_number, COALESCE(v_staff_email, 'Unassigned')),
    jsonb_build_object('assigned_staff_id', p_staff_id, 'reason', p_reason)
  );

  IF p_staff_id IS NOT NULL THEN
    INSERT INTO public.admin_notifications (notification_type, title, message, entity_type, entity_id, recipient_user_id)
    VALUES (
      'order_assigned',
      'Order Assigned',
      format('Order %s has been assigned to you.', v_order.order_number),
      'order',
      p_order_id,
      p_staff_id
    );
  END IF;

  RETURN v_order;
END;
$$;

-- 6.5 Submit & review stock adjustment requests
CREATE OR REPLACE FUNCTION public.submit_stock_adjustment_request(
  p_variant_id uuid,
  p_quantity_delta integer,
  p_movement_type public.inventory_movement_type,
  p_reason text
)
RETURNS public.inventory_adjustment_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.inventory_adjustment_requests%ROWTYPE;
BEGIN
  IF NOT public.has_permission('inventory.request_adjustment') THEN
    RAISE EXCEPTION 'Forbidden: inventory.request_adjustment permission required.';
  END IF;

  IF p_quantity_delta IS NULL OR p_quantity_delta = 0 THEN
    RAISE EXCEPTION 'Quantity delta must be non-zero.';
  END IF;

  INSERT INTO public.inventory_adjustment_requests (
    variant_id, requested_by, quantity_delta, movement_type, reason, status
  ) VALUES (
    p_variant_id, auth.uid(), p_quantity_delta, p_movement_type, trim(p_reason), 'pending'
  )
  RETURNING * INTO v_req;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'inventory.adjustment_requested',
    'product_variant',
    p_variant_id,
    format('Requested stock adjustment of %s (%s)', p_quantity_delta, trim(p_reason)),
    jsonb_build_object('request_id', v_req.id, 'delta', p_quantity_delta)
  );

  RETURN v_req;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_stock_adjustment_request(
  p_request_id uuid,
  p_approve boolean,
  p_review_note text DEFAULT NULL
)
RETURNS public.inventory_adjustment_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.inventory_adjustment_requests%ROWTYPE;
BEGIN
  IF NOT public.has_permission('inventory.adjust') THEN
    RAISE EXCEPTION 'Forbidden: inventory.adjust permission required.';
  END IF;

  SELECT * INTO v_req FROM public.inventory_adjustment_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Pending adjustment request not found.';
  END IF;

  IF v_req.requested_by = auth.uid() AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Maker-checker rule: requester cannot approve their own stock adjustment request.';
  END IF;

  IF p_approve THEN
    PERFORM public.adjust_inventory_stock(
      v_req.variant_id,
      v_req.quantity_delta,
      v_req.movement_type,
      format('Approved request #%s: %s', v_req.id, v_req.reason),
      NULL
    );
  END IF;

  UPDATE public.inventory_adjustment_requests
  SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
      reviewed_by = auth.uid(),
      reviewed_at = timezone('utc', now()),
      review_note = p_review_note,
      updated_at = timezone('utc', now())
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  RETURN v_req;
END;
$$;

-- 6.6 Staff task workflow RPC
CREATE OR REPLACE FUNCTION public.staff_update_task_status(
  p_task_id uuid,
  p_status text,
  p_completion_note text DEFAULT NULL
)
RETURNS public.staff_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task public.staff_tasks%ROWTYPE;
BEGIN
  IF NOT (public.has_permission('tasks.update_assigned') OR public.has_permission('tasks.manage')) THEN
    RAISE EXCEPTION 'Forbidden: task update permission required.';
  END IF;

  SELECT * INTO v_task FROM public.staff_tasks WHERE id = p_task_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found.';
  END IF;

  IF v_task.assigned_to <> auth.uid() AND NOT public.has_permission('tasks.manage') THEN
    RAISE EXCEPTION 'Forbidden: you can only update tasks assigned to you.';
  END IF;

  IF p_status NOT IN ('assigned', 'in_progress', 'completed', 'escalated', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid task status.';
  END IF;

  IF p_status = 'cancelled' AND NOT public.has_permission('tasks.manage') THEN
    RAISE EXCEPTION 'Only task managers may cancel tasks.';
  END IF;

  UPDATE public.staff_tasks
  SET status = p_status,
      completion_note = COALESCE(NULLIF(trim(COALESCE(p_completion_note, '')), ''), completion_note),
      completed_at = CASE WHEN p_status = 'completed' THEN timezone('utc', now()) ELSE completed_at END,
      updated_at = timezone('utc', now())
  WHERE id = p_task_id
  RETURNING * INTO v_task;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'task.status_updated',
    'staff_task',
    p_task_id,
    format('Task "%s" moved to %s', v_task.title, p_status),
    jsonb_build_object('status', p_status, 'note', p_completion_note)
  );

  RETURN v_task;
END;
$$;

-- 6.7 Support ticket reply / assign / transition RPC
CREATE OR REPLACE FUNCTION public.staff_reply_support_ticket(
  p_ticket_id uuid,
  p_message text,
  p_is_internal_note boolean DEFAULT false,
  p_new_status text DEFAULT NULL,
  p_assign_to uuid DEFAULT NULL
)
RETURNS public.support_tickets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket public.support_tickets%ROWTYPE;
BEGIN
  IF NOT public.has_permission('support.reply') THEN
    RAISE EXCEPTION 'Forbidden: support.reply permission required.';
  END IF;

  SELECT * INTO v_ticket FROM public.support_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support ticket not found.';
  END IF;

  IF v_ticket.assigned_to IS NOT NULL AND v_ticket.assigned_to <> auth.uid() AND NOT public.has_permission('support.assign') THEN
    RAISE EXCEPTION 'Forbidden: ticket is assigned to another staff member.';
  END IF;

  IF p_assign_to IS NOT NULL AND NOT public.has_permission('support.assign') THEN
    RAISE EXCEPTION 'Forbidden: support.assign permission required to reassign tickets.';
  END IF;

  INSERT INTO public.support_ticket_messages (ticket_id, sender_id, sender_role, is_internal_note, message)
  VALUES (
    p_ticket_id,
    auth.uid(),
    CASE WHEN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND account_type = 'admin') THEN 'admin' ELSE 'staff' END,
    COALESCE(p_is_internal_note, false),
    trim(p_message)
  );

  UPDATE public.support_tickets
  SET status = COALESCE(p_new_status, status),
      assigned_to = COALESCE(p_assign_to, assigned_to),
      updated_at = timezone('utc', now())
  WHERE id = p_ticket_id
  RETURNING * INTO v_ticket;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'support.ticket_updated',
    'support_ticket',
    p_ticket_id,
    format('Updated support ticket %s (%s)', v_ticket.ticket_number, v_ticket.status),
    jsonb_build_object('internal_note', p_is_internal_note, 'status', v_ticket.status)
  );

  RETURN v_ticket;
END;
$$;

-- 6.8 Staff shipment record update RPC (packing / dispatch / manual tracking reference)
CREATE OR REPLACE FUNCTION public.staff_update_shipment(
  p_order_id uuid,
  p_courier_name text,
  p_tracking_number text,
  p_status public.shipment_status,
  p_notes text DEFAULT NULL
)
RETURNS public.shipments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
BEGIN
  IF NOT public.has_permission('shipments.update') THEN
    RAISE EXCEPTION 'Forbidden: shipments.update permission required.';
  END IF;

  IF p_status = 'delivered' AND NOT public.has_permission('orders.manage') THEN
    RAISE EXCEPTION 'Marking shipment delivered requires orders.manage verification.';
  END IF;

  SELECT * INTO v_shipment FROM public.shipments WHERE order_id = p_order_id LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO public.shipments (order_id, courier_name, tracking_number, status, notes, dispatched_at)
    VALUES (
      p_order_id,
      NULLIF(trim(COALESCE(p_courier_name, '')), ''),
      NULLIF(trim(COALESCE(p_tracking_number, '')), ''),
      p_status,
      NULLIF(trim(COALESCE(p_notes, '')), ''),
      CASE WHEN p_status IN ('dispatched', 'in_transit') THEN timezone('utc', now()) ELSE NULL END
    )
    RETURNING * INTO v_shipment;
  ELSE
    UPDATE public.shipments
    SET courier_name = COALESCE(NULLIF(trim(COALESCE(p_courier_name, '')), ''), courier_name),
        tracking_number = COALESCE(NULLIF(trim(COALESCE(p_tracking_number, '')), ''), tracking_number),
        status = p_status,
        notes = COALESCE(NULLIF(trim(COALESCE(p_notes, '')), ''), notes),
        dispatched_at = CASE WHEN p_status IN ('dispatched', 'in_transit') AND dispatched_at IS NULL THEN timezone('utc', now()) ELSE dispatched_at END,
        delivered_at = CASE WHEN p_status = 'delivered' AND delivered_at IS NULL THEN timezone('utc', now()) ELSE delivered_at END,
        updated_at = timezone('utc', now())
    WHERE id = v_shipment.id
    RETURNING * INTO v_shipment;
  END IF;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'shipment.updated',
    'order',
    p_order_id,
    format('Updated shipment status to %s', p_status),
    jsonb_build_object('courier_name', p_courier_name, 'tracking_number', p_tracking_number, 'status', p_status)
  );

  RETURN v_shipment;
END;
$$;

-- 6.9 Scoped Staff Dashboard & Operational Workload Summary RPC (no financial/profit data, no rankings)
CREATE OR REPLACE FUNCTION public.get_staff_operational_summary(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));
  v_since timestamptz := timezone('utc', now()) - make_interval(days => v_days);
BEGIN
  IF NOT public.is_active_admin_or_staff() THEN
    RAISE EXCEPTION 'Forbidden: active staff or admin session required.';
  END IF;

  RETURN jsonb_build_object(
    'period_days', v_days,
    'assigned_tasks_open', CASE WHEN public.has_permission('tasks.view_assigned') THEN (
      SELECT count(*) FROM public.staff_tasks WHERE assigned_to = v_uid AND status IN ('assigned', 'in_progress', 'escalated')
    ) ELSE 0 END,
    'assigned_tasks_completed', CASE WHEN public.has_permission('tasks.view_assigned') THEN (
      SELECT count(*) FROM public.staff_tasks WHERE assigned_to = v_uid AND status = 'completed' AND completed_at >= v_since
    ) ELSE 0 END,
    'assigned_orders_open', CASE WHEN public.has_permission('orders.view') THEN (
      SELECT count(*) FROM public.orders WHERE assigned_staff_id = v_uid AND status IN ('pending', 'confirmed', 'processing', 'packed')
    ) ELSE 0 END,
    'orders_processed_period', CASE WHEN public.has_permission('orders.view') THEN (
      SELECT count(*) FROM public.order_status_history WHERE changed_by = v_uid AND created_at >= v_since
    ) ELSE 0 END,
    'open_support_tickets', CASE WHEN public.has_permission('support.view') THEN (
      SELECT count(*) FROM public.support_tickets WHERE (assigned_to = v_uid OR assigned_to IS NULL) AND status IN ('open', 'in_progress', 'awaiting_customer', 'escalated')
    ) ELSE 0 END,
    'low_stock_variants', CASE WHEN public.has_permission('inventory.view') THEN (
      SELECT count(*) FROM public.inventory_balances WHERE quantity_on_hand <= low_stock_threshold
    ) ELSE 0 END,
    'stock_adjustments_period', CASE WHEN public.has_permission('inventory.view') THEN (
      SELECT count(*) FROM public.inventory_movements WHERE acted_by = v_uid AND created_at >= v_since
    ) ELSE 0 END,
    'unread_notifications', (
      SELECT count(*) FROM public.admin_notifications WHERE recipient_user_id = v_uid AND is_read = false
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.manage_staff_account_status(uuid, boolean, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_user_permission_override(uuid, uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.staff_update_own_profile(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assign_order_to_staff(uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_stock_adjustment_request(uuid, integer, public.inventory_movement_type, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_stock_adjustment_request(uuid, boolean, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.staff_update_task_status(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.staff_reply_support_ticket(uuid, text, boolean, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.staff_update_shipment(uuid, text, text, public.shipment_status, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_staff_operational_summary(integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.manage_staff_account_status(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_user_permission_override(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_update_own_profile(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_order_to_staff(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_stock_adjustment_request(uuid, integer, public.inventory_movement_type, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_stock_adjustment_request(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_update_task_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_reply_support_ticket(uuid, text, boolean, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_update_shipment(uuid, text, text, public.shipment_status, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_staff_operational_summary(integer) TO authenticated;
