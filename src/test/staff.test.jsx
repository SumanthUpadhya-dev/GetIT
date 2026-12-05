import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { evaluateEffectivePermissions } from '../lib/permissions.js';

const mockUseAuth = vi.fn();
const { mockMaybeSingle, mockRpc } = vi.hoisted(() => ({
  mockMaybeSingle: vi.fn(),
  mockRpc: vi.fn()
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth()
}));

vi.mock('../config/env.js', () => ({
  env: {
    supabaseUrl: 'https://example.supabase.co',
    supabaseAnonKey: 'anon-test-key',
    isConfigured: true
  }
}));

vi.mock('../lib/supabaseClient.js', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        ilike: () => ({
          maybeSingle: mockMaybeSingle
        })
      })
    }),
    rpc: mockRpc
  }
}));

import { StaffLayout } from '../layouts/StaffLayout.jsx';
import { createStaffUserAccount } from '../services/staffService.js';

describe('evaluateEffectivePermissions', () => {
  it('blocks customer accounts and inactive staff profiles completely', () => {
    const customerRes = evaluateEffectivePermissions({
      profile: { id: 'u1', is_active: true, account_type: 'customer' },
      activeRoles: [
        {
          is_active: true,
          key: 'super_admin',
          role_permissions: [{ permissions: { key: 'orders.view' } }]
        }
      ],
      overrides: [{ effect: 'grant', permission_key: 'orders.view' }]
    });
    expect(customerRes.isAdmin).toBe(false);
    expect(customerRes.isStaff).toBe(false);
    expect(customerRes.permissions.size).toBe(0);

    const inactiveStaffRes = evaluateEffectivePermissions({
      profile: { id: 'u2', is_active: false, account_type: 'staff' },
      activeRoles: [
        {
          is_active: true,
          key: 'order_staff',
          role_permissions: [{ permissions: { key: 'orders.view' } }]
        }
      ]
    });
    expect(inactiveStaffRes.isStaff).toBe(false);
    expect(inactiveStaffRes.permissions.size).toBe(0);
  });

  it('grants least-privilege union across active roles while ignoring inactive roles', () => {
    const res = evaluateEffectivePermissions({
      profile: { id: 's1', is_active: true, account_type: 'staff' },
      activeRoles: [
        {
          is_active: true,
          key: 'warehouse_packer',
          role_permissions: [
            { permissions: { key: 'orders.view' } },
            { permissions: { key: 'shipments.view' } }
          ]
        },
        {
          is_active: false,
          key: 'disabled_role',
          role_permissions: [{ permissions: { key: 'settings.manage' } }]
        }
      ],
      overrides: [{ effect: 'grant', permission_key: 'tasks.view_assigned' }]
    });

    expect(res.isStaff).toBe(true);
    expect(res.isAdmin).toBe(false);
    expect(res.permissions.has('orders.view')).toBe(true);
    expect(res.permissions.has('shipments.view')).toBe(true);
    expect(res.permissions.has('tasks.view_assigned')).toBe(true);
    expect(res.permissions.has('settings.manage')).toBe(false);
  });

  it('enforces explicit deny override ahead of both role grants and explicit grants', () => {
    const res = evaluateEffectivePermissions({
      profile: { id: 's2', is_active: true, account_type: 'staff' },
      activeRoles: [
        {
          is_active: true,
          key: 'support_agent',
          role_permissions: [
            { permissions: { key: 'support.view' } },
            { permissions: { key: 'support.reply' } }
          ]
        }
      ],
      overrides: [
        { effect: 'grant', permission_key: 'support.reply' },
        { effect: 'deny', permission_key: 'support.reply' }
      ]
    });

    expect(res.permissions.has('support.view')).toBe(true);
    expect(res.permissions.has('support.reply')).toBe(false);
    expect(res.denied.has('support.reply')).toBe(true);
  });

  it('recognizes active admin with super_admin role', () => {
    const res = evaluateEffectivePermissions({
      profile: { id: 'a1', is_active: true, account_type: 'admin' },
      activeRoles: [{ is_active: true, key: 'super_admin', role_permissions: [] }]
    });
    expect(res.isSuperAdmin).toBe(true);
    expect(res.isAdmin).toBe(true);
    expect(res.isStaff).toBe(false);
  });
});

describe('StaffLayout navigation filtering', () => {
  it('shows only permitted modules and hides Admin Panel link for staff users', () => {
    const granted = new Set(['orders.view', 'tasks.view_assigned']);
    mockUseAuth.mockReturnValue({
      profile: { full_name: 'Asha Rao', email: 'asha@getit.in', account_type: 'staff' },
      roles: [{ key: 'fulfillment_staff', name: 'Fulfillment Staff' }],
      isAdmin: false,
      hasPermission: (key) => granted.has(key),
      signOut: vi.fn()
    });

    render(
      <MemoryRouter initialEntries={['/staff']}>
        <Routes>
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<div>Staff Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getAllByText('My Tasks').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Orders').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Notifications').length).toBeGreaterThan(0);
    expect(screen.queryByText('Inventory')).not.toBeInTheDocument();
    expect(screen.queryByText('Customer Support')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
  });

  it('shows Admin Panel switch button when logged-in user is an Admin', () => {
    mockUseAuth.mockReturnValue({
      profile: { full_name: 'GetIT Admin', email: 'admin@getit.in', account_type: 'admin' },
      roles: [{ key: 'super_admin', name: 'Super Admin' }],
      isAdmin: true,
      hasPermission: () => true,
      signOut: vi.fn()
    });

    render(
      <MemoryRouter initialEntries={['/staff']}>
        <Routes>
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<div>Staff Home</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
    expect(screen.getAllByText('Inventory').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Shipments').length).toBeGreaterThan(0);
  });
});

describe('createStaffUserAccount', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    mockMaybeSingle.mockReset();
    mockRpc.mockReset();
  });

  it('rejects provisioning when email already exists in profiles', async () => {
    mockMaybeSingle.mockResolvedValue({
      data: { id: 'existing-1', email: 'asha@getit.in', account_type: 'customer' },
      error: null
    });

    await expect(
      createStaffUserAccount({
        fullName: 'Asha Rao',
        email: 'asha@getit.in',
        password: 'Password123!',
        roleId: 'role-1'
      })
    ).rejects.toThrow(/already exists/i);
  });

  it('calls isolated /auth/v1/signup and assigns role via manage_user_role RPC', async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockRpc.mockResolvedValue({ error: null });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        user: {
          id: 'new-staff-uuid',
          email: 'asha@getit.in',
          identities: [{ id: 'id-1' }]
        }
      })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await createStaffUserAccount({
      fullName: 'Asha Rao',
      email: 'ASHA@getit.in',
      password: 'Password123!',
      roleId: 'role-ops',
      reason: 'Warehouse hire'
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.supabase.co/auth/v1/signup',
      expect.objectContaining({ method: 'POST' })
    );
    expect(mockRpc).toHaveBeenCalledWith('manage_user_role', {
      p_target_user_id: 'new-staff-uuid',
      p_role_id: 'role-ops',
      p_grant: true,
      p_reason: 'Warehouse hire'
    });
    expect(result).toEqual({
      userId: 'new-staff-uuid',
      email: 'asha@getit.in',
      fullName: 'Asha Rao',
      requiresEmailConfirmation: true
    });
  });
});
