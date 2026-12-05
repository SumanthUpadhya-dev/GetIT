import {
  LayoutDashboard,
  Package,
  FolderTree,
  Tag,
  SlidersHorizontal,
  Handshake,
  Boxes,
  ShoppingBag,
  Users,
  TicketPercent,
  ReceiptIndianRupee,
  Image as ImageIcon,
  Settings,
  Truck,
  Bell,
  History,
  UserCog,
  ShieldCheck,
  ClipboardList,
  LifeBuoy
} from 'lucide-react';

export const ADMIN_NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, permission: 'dashboard.view' }
    ]
  },
  {
    group: 'Catalogue',
    items: [
      { label: 'Products', path: '/admin/products', icon: Package, permission: 'products.view' },
      { label: 'Categories', path: '/admin/categories', icon: FolderTree, permission: 'categories.manage' },
      { label: 'Brands', path: '/admin/brands', icon: Tag, permission: 'brands.manage' },
      { label: 'Attributes & Sizes', path: '/admin/attributes', icon: SlidersHorizontal, permission: 'attributes.manage' }
    ]
  },
  {
    group: 'Partners',
    items: [
      { label: 'Dealers & Suppliers', path: '/admin/partners', icon: Handshake, permission: 'partners.manage' }
    ]
  },
  {
    group: 'Inventory',
    items: [
      { label: 'Stock & Alerts', path: '/admin/inventory', icon: Boxes, permission: 'inventory.view' }
    ]
  },
  {
    group: 'Sales',
    items: [
      { label: 'Orders', path: '/admin/orders', icon: ShoppingBag, permission: 'orders.view' },
      { label: 'Customers', path: '/admin/customers', icon: Users, permission: 'customers.view' },
      { label: 'Coupons', path: '/admin/coupons', icon: TicketPercent, permission: 'coupons.manage' }
    ]
  },
  {
    group: 'Finance & Tax',
    items: [
      { label: 'GST & Tax Rules', path: '/admin/tax', icon: ReceiptIndianRupee, permission: 'tax.view' }
    ]
  },
  {
    group: 'Website',
    items: [
      { label: 'Homepage Banners', path: '/admin/banners', icon: ImageIcon, permission: 'banners.manage' },
      { label: 'Website Settings', path: '/admin/settings', icon: Settings, permission: 'settings.manage' }
    ]
  },
  {
    group: 'Operations',
    items: [
      { label: 'Shipping Config', path: '/admin/shipping', icon: Truck, permission: 'shipping.manage' },
      { label: 'Staff Tasks', path: '/admin/tasks', icon: ClipboardList, permission: 'tasks.manage' },
      { label: 'Support Tickets', path: '/admin/support', icon: LifeBuoy, permission: 'support.assign' },
      { label: 'Notifications', path: '/admin/notifications', icon: Bell, permission: 'notifications.view' },
      { label: 'Activity Logs', path: '/admin/activity', icon: History, permission: 'activity_logs.view' }
    ]
  },
  {
    group: 'Administration',
    items: [
      { label: 'Staff Accounts', path: '/admin/staff', icon: UserCog, permission: 'staff.manage' },
      { label: 'Roles & Permissions', path: '/admin/roles', icon: ShieldCheck, permission: 'roles.manage' }
    ]
  }
];
