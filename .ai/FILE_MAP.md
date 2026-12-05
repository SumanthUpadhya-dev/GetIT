# GetIT — File Map (Phase 1)

| Path | Purpose |
|---|---|
| `database_setup.sql` | Single consolidated Phase 1 Supabase PostgreSQL schema, RPCs, triggers, RLS, Storage, seeds, bootstrap, and verification queries |
| `docs/DATABASE_SETUP.md` | Step-by-step manual owner guide for Supabase SQL Editor execution & Dashboard configuration |
| `public/assets/brand/getit-logo-original.png` | Preserved original GetIT RGBA emblem (`1536x1024`, copied verbatim from `ref/`) |
| `.env.example` | Public frontend environment variable template (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) |
| `package.json`, `vite.config.js`, `eslint.config.js`, `index.html` | Vite + React + JavaScript + Tailwind v4 + ESLint + Vitest configuration |
| `src/styles/index.css` | Tailwind CSS v4 `@theme` design tokens (Modern Athletic Premium) + focus & reduced-motion rules |
| `src/config/env.js`, `src/config/navigation.js` | Env validation & permission-mapped admin sidebar navigation |
| `src/lib/supabaseClient.js`, `money.js`, `errors.js`, `formatters.js` | Supabase client, INR paise math, PostgREST error mapping, slug/GSTIN/upload validators |
| `src/context/AuthContext.jsx`, `ToastContext.jsx` | Session/RBAC loader & accessible toast notifications |
| `src/layouts/AdminLayout.jsx` | Collapsible desktop sidebar, mobile drawer, top bar, permission-filtered nav |
| `src/components/common/*` | `DataTable`, `Modal`, `ConfirmDialog`, `FormField`, `MediaUploader`, `PageHeader`, `StatusBadge`, `EmptyState`, `SetupRequiredView` |
| `src/services/*` | `storageService`, `dashboardService`, `auditHelper`, `catalogService`, `partnersService`, `inventoryService`, `salesService`, `taxService`, `operationsService`, `staffService` |
| `src/pages/auth/LoginPage.jsx` | Admin sign-in page (no public sign-up) |
| `src/pages/dashboard/DashboardPage.jsx` | Aggregate KPIs, daily order trend, status mix, recent orders/logs |
| `src/pages/products/ProductsPage.jsx` | Product CRUD, pricing in paise, SKU variants, multi-image Storage gallery |
| `src/pages/categories/CategoriesPage.jsx` | Hierarchical categories, cycle guard, reordering, archival |
| `src/pages/brands/BrandsPage.jsx` | Brand CRUD, logo upload, archival |
| `src/pages/attributes/AttributesPage.jsx` | Configurable footwear/clothing attributes & colour swatches |
| `src/pages/partners/PartnersPage.jsx` | Unified `business_partners` + `partner_roles` (dealer/supplier/vendor tag) |
| `src/pages/inventory/InventoryPage.jsx` | Stock balances, atomic `adjust_inventory_stock`, thresholds, movement ledger |
| `src/pages/orders/OrdersPage.jsx` | Order list, purchase-time snapshots, validated `transition_order_status` |
| `src/pages/customers/CustomersPage.jsx` | Customer profiles, addresses, order history, active toggle |
| `src/pages/coupons/CouponsPage.jsx` | Coupon CRUD, limits, validity windows |
| `src/pages/tax/TaxPage.jsx` | HSN codes & CGST/SGST/IGST rate schedules (unseeded by default) |
| `src/pages/banners/BannersPage.jsx` | Homepage banner CRUD & `homepage-banners` Storage uploads |
| `src/pages/settings/SettingsPage.jsx` | Store profile, GSTIN, policy summaries |
| `src/pages/shipping/ShippingPage.jsx` | Configuration-only shipping & COD rules |
| `src/pages/notifications/NotificationsPage.jsx` | Internal admin notifications & read/unread state |
| `src/pages/activity/ActivityLogsPage.jsx` | Append-only audit log viewer with JSON diff modal |
| `src/pages/staff/StaffPage.jsx` | Staff accounts, role assignment/revocation, role history |
| `src/pages/roles/RolesPage.jsx` | Custom roles & granular permission matrix |
| `src/test/setup.js`, `money.test.js`, `app.test.jsx`, `modal.test.jsx`, `storefront.test.jsx` | Vitest + React Testing Library test suites |
| `supabase_phase2_storefront.sql` | Additive Phase 2 SQL (carts, wishlists, reviews, public/customer RLS, trusted storefront RPCs) |
| `docs/PHASE2_DATABASE_SETUP.md` | Manual owner execution guide for `supabase_phase2_storefront.sql` |
| `src/context/CartContext.jsx`, `WishlistContext.jsx` | Persistent cart (guest localStorage merge + live DB revalidation) & private wishlist state |
| `src/services/storefrontService.js`, `customerAccountService.js` | Public catalogue queries, stock RPC, coupon validation, customer profile/addresses/orders/COD checkout |
| `src/components/storefront/StorefrontLayout.jsx`, `ProductCard.jsx` | Customer header, mobile drawer, footer, and product card component |
| `src/pages/storefront/HomePage.jsx`, `ShopPage.jsx`, `ProductDetailPage.jsx`, `OffersPage.jsx` | Storefront homepage, listing/search/filters, PDP with variants & reviews, active offers |
| `src/pages/storefront/CustomerAuthPages.jsx`, `CartPage.jsx`, `WishlistPage.jsx`, `AccountPages.jsx`, `CheckoutPage.jsx`, `CustomerOrdersPages.jsx`, `PolicyPages.jsx` | Customer auth, cart, private wishlist, account/addresses, server-validated checkout, order history/confirmation, policy pages |
| `supabase_phase3_staff.sql` | Additive Phase 3 Staff Panel schema, overrides, tasks, tickets, stock requests, hardened RLS, and 10 RPCs |
| `docs/PHASE3_DATABASE_SETUP.md` | Manual owner execution & configuration guide for `supabase_phase3_staff.sql` |
| `src/lib/permissions.js` | Shared least-privilege permission evaluator (`evaluateEffectivePermissions`) |
| `src/config/staffNavigation.js` | Permission-mapped `/staff/*` sidebar navigation (`STAFF_NAV_ITEMS`) |
| `src/layouts/StaffLayout.jsx` | Collapsible desktop sidebar & mobile drawer layout for Staff Portal |
| `src/pages/staff/StaffLoginPage.jsx` | Dedicated `/staff/login` authentication page |
| `src/pages/staff/StaffDashboardPage.jsx` | Non-financial role-scoped operational summary & quick shortcuts |
| `src/pages/staff/StaffProfilePage.jsx` | Staff self-profile editor & read-only role/override inspection |
| `src/pages/staff/StaffTasksPage.jsx` | Assigned task checklist & status/completion transitions (`staff_update_task_status`) |
| `src/pages/staff/StaffOperationsPages.jsx` | `StaffOrdersPage`, `StaffInventoryPage`, `StaffProductsPage`, `StaffSupportPage`, `StaffShipmentsPage`, `StaffNotificationsPage`, `StaffActivityPage`, `StaffReportsPage` |
| `src/pages/admin/AdminTasksPage.jsx` | Admin task creation, assignment & cancellation (`/admin/tasks`) |
| `src/pages/admin/AdminSupportPage.jsx` | Admin support ticket triage, assignment & replies (`/admin/support`) |
| `src/test/staff.test.jsx` | Vitest suite for `evaluateEffectivePermissions` and `StaffLayout` nav filtering |
