import {
  LayoutDashboard,
  ClipboardCheck,
  ShoppingBag,
  Boxes,
  Package,
  LifeBuoy,
  Truck,
  Bell,
  History,
  BarChart3,
  User
} from 'lucide-react';

export const STAFF_NAV_ITEMS = [
  { label: 'Dashboard', path: '/staff', icon: LayoutDashboard, permission: null, exact: true },
  { label: 'My Tasks', path: '/staff/tasks', icon: ClipboardCheck, permission: 'tasks.view_assigned' },
  { label: 'Orders', path: '/staff/orders', icon: ShoppingBag, permission: 'orders.view' },
  { label: 'Inventory', path: '/staff/inventory', icon: Boxes, permission: 'inventory.view' },
  { label: 'Products', path: '/staff/products', icon: Package, permission: 'products.view' },
  { label: 'Customer Support', path: '/staff/support', icon: LifeBuoy, permission: 'support.view' },
  { label: 'Shipments', path: '/staff/shipments', icon: Truck, permission: 'shipments.view' },
  { label: 'Operational Summary', path: '/staff/reports', icon: BarChart3, permission: 'reports.view_operational' },
  { label: 'Notifications', path: '/staff/notifications', icon: Bell, permission: null },
  { label: 'My Activity', path: '/staff/activity', icon: History, permission: 'activity.view_own' },
  { label: 'My Profile', path: '/staff/profile', icon: User, permission: null }
];
