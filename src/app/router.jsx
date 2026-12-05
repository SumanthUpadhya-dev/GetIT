import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { StorefrontLayout } from '../components/storefront/StorefrontLayout.jsx';
import { AccessDeniedView, SetupRequiredView } from '../components/common/SetupRequiredView.jsx';

// Lazy-loaded Admin layout & pages so customer storefront visitors do not download admin bundles
const AdminLayout = lazy(() => import('../layouts/AdminLayout.jsx').then((m) => ({ default: m.AdminLayout })));
const AdminLoginPage = lazy(() => import('../pages/auth/LoginPage.jsx').then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage.jsx').then((m) => ({ default: m.DashboardPage })));
const ProductsPage = lazy(() => import('../pages/products/ProductsPage.jsx').then((m) => ({ default: m.ProductsPage })));
const CategoriesPage = lazy(() => import('../pages/categories/CategoriesPage.jsx').then((m) => ({ default: m.CategoriesPage })));
const BrandsPage = lazy(() => import('../pages/brands/BrandsPage.jsx').then((m) => ({ default: m.BrandsPage })));
const AttributesPage = lazy(() => import('../pages/attributes/AttributesPage.jsx').then((m) => ({ default: m.AttributesPage })));
const PartnersPage = lazy(() => import('../pages/partners/PartnersPage.jsx').then((m) => ({ default: m.PartnersPage })));
const InventoryPage = lazy(() => import('../pages/inventory/InventoryPage.jsx').then((m) => ({ default: m.InventoryPage })));
const OrdersPage = lazy(() => import('../pages/orders/OrdersPage.jsx').then((m) => ({ default: m.OrdersPage })));
const CustomersPage = lazy(() => import('../pages/customers/CustomersPage.jsx').then((m) => ({ default: m.CustomersPage })));
const CouponsPage = lazy(() => import('../pages/coupons/CouponsPage.jsx').then((m) => ({ default: m.CouponsPage })));
const TaxPage = lazy(() => import('../pages/tax/TaxPage.jsx').then((m) => ({ default: m.TaxPage })));
const BannersPage = lazy(() => import('../pages/banners/BannersPage.jsx').then((m) => ({ default: m.BannersPage })));
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage.jsx').then((m) => ({ default: m.SettingsPage })));
const ShippingPage = lazy(() => import('../pages/shipping/ShippingPage.jsx').then((m) => ({ default: m.ShippingPage })));
const NotificationsPage = lazy(() => import('../pages/notifications/NotificationsPage.jsx').then((m) => ({ default: m.NotificationsPage })));
const ActivityLogsPage = lazy(() => import('../pages/activity/ActivityLogsPage.jsx').then((m) => ({ default: m.ActivityLogsPage })));
const StaffPage = lazy(() => import('../pages/staff/StaffPage.jsx').then((m) => ({ default: m.StaffPage })));
const RolesPage = lazy(() => import('../pages/roles/RolesPage.jsx').then((m) => ({ default: m.RolesPage })));
const AdminTasksPage = lazy(() => import('../pages/admin/AdminTasksPage.jsx').then((m) => ({ default: m.AdminTasksPage })));
const AdminSupportPage = lazy(() => import('../pages/admin/AdminSupportPage.jsx').then((m) => ({ default: m.AdminSupportPage })));

// Lazy-loaded Staff Portal layout & pages
const StaffLayout = lazy(() => import('../layouts/StaffLayout.jsx').then((m) => ({ default: m.StaffLayout })));
const StaffLoginPage = lazy(() => import('../pages/staff/StaffLoginPage.jsx').then((m) => ({ default: m.StaffLoginPage })));
const StaffDashboardPage = lazy(() => import('../pages/staff/StaffDashboardPage.jsx').then((m) => ({ default: m.StaffDashboardPage })));
const StaffProfilePage = lazy(() => import('../pages/staff/StaffProfilePage.jsx').then((m) => ({ default: m.StaffProfilePage })));
const StaffTasksPage = lazy(() => import('../pages/staff/StaffTasksPage.jsx').then((m) => ({ default: m.StaffTasksPage })));
const StaffOrdersPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffOrdersPage })));
const StaffInventoryPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffInventoryPage })));
const StaffProductsPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffProductsPage })));
const StaffSupportPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffSupportPage })));
const StaffShipmentsPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffShipmentsPage })));
const StaffNotificationsPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffNotificationsPage })));
const StaffActivityPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffActivityPage })));
const StaffReportsPage = lazy(() => import('../pages/staff/StaffOperationsPages.jsx').then((m) => ({ default: m.StaffReportsPage })));

// Customer storefront pages (lazy-loaded per route)
const HomePage = lazy(() => import('../pages/storefront/HomePage.jsx').then((m) => ({ default: m.HomePage })));
const ShopPage = lazy(() => import('../pages/storefront/ShopPage.jsx').then((m) => ({ default: m.ShopPage })));
const ProductDetailPage = lazy(() => import('../pages/storefront/ProductDetailPage.jsx').then((m) => ({ default: m.ProductDetailPage })));
const OffersPage = lazy(() => import('../pages/storefront/OffersPage.jsx').then((m) => ({ default: m.OffersPage })));
const CartPage = lazy(() => import('../pages/storefront/CartPage.jsx').then((m) => ({ default: m.CartPage })));
const WishlistPage = lazy(() => import('../pages/storefront/WishlistPage.jsx').then((m) => ({ default: m.WishlistPage })));
const CustomerLoginPage = lazy(() => import('../pages/storefront/CustomerAuthPages.jsx').then((m) => ({ default: m.CustomerLoginPage })));
const CustomerRegisterPage = lazy(() => import('../pages/storefront/CustomerAuthPages.jsx').then((m) => ({ default: m.CustomerRegisterPage })));
const ForgotPasswordPage = lazy(() => import('../pages/storefront/CustomerAuthPages.jsx').then((m) => ({ default: m.ForgotPasswordPage })));
const AccountLayout = lazy(() => import('../pages/storefront/AccountPages.jsx').then((m) => ({ default: m.AccountLayout })));
const AccountOverviewPage = lazy(() => import('../pages/storefront/AccountPages.jsx').then((m) => ({ default: m.AccountOverviewPage })));
const AccountProfilePage = lazy(() => import('../pages/storefront/AccountPages.jsx').then((m) => ({ default: m.AccountProfilePage })));
const AccountAddressesPage = lazy(() => import('../pages/storefront/AccountPages.jsx').then((m) => ({ default: m.AccountAddressesPage })));
const AccountReviewsPage = lazy(() => import('../pages/storefront/AccountPages.jsx').then((m) => ({ default: m.AccountReviewsPage })));
const CheckoutPage = lazy(() => import('../pages/storefront/CheckoutPage.jsx').then((m) => ({ default: m.CheckoutPage })));
const CustomerOrdersPage = lazy(() => import('../pages/storefront/CustomerOrdersPages.jsx').then((m) => ({ default: m.CustomerOrdersPage })));
const CustomerOrderDetailPage = lazy(() => import('../pages/storefront/CustomerOrdersPages.jsx').then((m) => ({ default: m.CustomerOrderDetailPage })));
const PolicyPage = lazy(() => import('../pages/storefront/PolicyPages.jsx').then((m) => ({ default: m.PolicyPage })));

function RouteFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-sand-200 border-t-ink" />
    </div>
  );
}

function PermissionRoute({ permission, children }) {
  const { hasPermission } = useAuth();
  if (!hasPermission(permission)) {
    return (
      <div className="rounded-2xl border border-line bg-white p-8 text-center">
        <h2 className="text-lg font-extrabold uppercase text-ink">Permission Denied</h2>
        <p className="mt-1 text-sm text-stone-700">
          Your assigned role does not include <code>{permission}</code>.
        </p>
      </div>
    );
  }
  return children;
}

function SessionLoader({ label }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-sand-200 border-t-ink" />
        <p className="mt-3 text-xs font-bold uppercase tracking-wider text-stone-500">{label}</p>
      </div>
    </div>
  );
}

function ProtectedAdminRoot() {
  const { session, profile, roles, isAdmin, loading, setupMissing, accessDenied, signOut, refreshAuthorization } =
    useAuth();

  if (setupMissing) return <SetupRequiredView onRetry={refreshAuthorization} />;
  if (loading) return <SessionLoader label="Verifying GetIT Admin Session..." />;

  if (!session) return <Navigate to="/admin/login" replace />;
  if (accessDenied || !profile || !isAdmin || roles.length === 0) {
    return <AccessDeniedView email={session.user?.email} onSignOut={signOut} />;
  }
  return <AdminLayout />;
}

function ProtectedStaffRoot() {
  const { session, profile, isAdminOrStaff, loading, setupMissing, accessDenied, signOut, refreshAuthorization } =
    useAuth();

  if (setupMissing) return <SetupRequiredView onRetry={refreshAuthorization} />;
  if (loading) return <SessionLoader label="Verifying GetIT Staff Session..." />;

  if (!session) return <Navigate to="/staff/login" replace />;
  if (accessDenied || !profile || !isAdminOrStaff) {
    return <AccessDeniedView email={session.user?.email} onSignOut={signOut} />;
  }
  return <StaffLayout />;
}

function ProtectedCustomerRoute({ children }) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <RouteFallback />;
  if (!session || !profile) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [pathname, search, hash]);
  return null;
}

export function AppRouter() {
  const { setupMissing, refreshAuthorization } = useAuth();

  if (setupMissing) {
    return <SetupRequiredView onRetry={refreshAuthorization} />;
  }

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        {/* Public & Customer Storefront Routes */}
        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage mode="shop" />} />
          <Route path="/categories/:slug" element={<ShopPage mode="category" />} />
          <Route path="/brands/:slug" element={<ShopPage mode="brand" />} />
          <Route path="/search" element={<ShopPage mode="search" />} />
          <Route path="/products/:slug" element={<ProductDetailPage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/login" element={<CustomerLoginPage />} />
          <Route path="/register" element={<CustomerRegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/contact" element={<PolicyPage type="contact" />} />
          <Route path="/shipping-policy" element={<PolicyPage type="shipping" />} />
          <Route path="/returns-policy" element={<PolicyPage type="returns" />} />
          <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
          <Route path="/terms" element={<PolicyPage type="terms" />} />

          <Route
            path="/checkout"
            element={
              <ProtectedCustomerRoute>
                <CheckoutPage />
              </ProtectedCustomerRoute>
            }
          />
          <Route
            path="/order-confirmation/:id"
            element={
              <ProtectedCustomerRoute>
                <CustomerOrderDetailPage confirmationMode />
              </ProtectedCustomerRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedCustomerRoute>
                <AccountLayout />
              </ProtectedCustomerRoute>
            }
          >
            <Route index element={<AccountOverviewPage />} />
            <Route path="profile" element={<AccountProfilePage />} />
            <Route path="addresses" element={<AccountAddressesPage />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
            <Route path="orders/:id" element={<CustomerOrderDetailPage />} />
            <Route path="reviews" element={<AccountReviewsPage />} />
          </Route>
        </Route>

        {/* Admin Panel Routes */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<ProtectedAdminRoot />}>
          <Route index element={<PermissionRoute permission="dashboard.view"><DashboardPage /></PermissionRoute>} />
          <Route path="products" element={<PermissionRoute permission="products.view"><ProductsPage /></PermissionRoute>} />
          <Route path="categories" element={<PermissionRoute permission="categories.manage"><CategoriesPage /></PermissionRoute>} />
          <Route path="brands" element={<PermissionRoute permission="brands.manage"><BrandsPage /></PermissionRoute>} />
          <Route path="attributes" element={<PermissionRoute permission="attributes.manage"><AttributesPage /></PermissionRoute>} />
          <Route path="partners" element={<PermissionRoute permission="partners.manage"><PartnersPage /></PermissionRoute>} />
          <Route path="inventory" element={<PermissionRoute permission="inventory.view"><InventoryPage /></PermissionRoute>} />
          <Route path="orders" element={<PermissionRoute permission="orders.view"><OrdersPage /></PermissionRoute>} />
          <Route path="customers" element={<PermissionRoute permission="customers.view"><CustomersPage /></PermissionRoute>} />
          <Route path="coupons" element={<PermissionRoute permission="coupons.manage"><CouponsPage /></PermissionRoute>} />
          <Route path="tax" element={<PermissionRoute permission="tax.view"><TaxPage /></PermissionRoute>} />
          <Route path="banners" element={<PermissionRoute permission="banners.manage"><BannersPage /></PermissionRoute>} />
          <Route path="settings" element={<PermissionRoute permission="settings.manage"><SettingsPage /></PermissionRoute>} />
          <Route path="shipping" element={<PermissionRoute permission="shipping.manage"><ShippingPage /></PermissionRoute>} />
          <Route path="notifications" element={<PermissionRoute permission="notifications.view"><NotificationsPage /></PermissionRoute>} />
          <Route path="activity" element={<PermissionRoute permission="activity_logs.view"><ActivityLogsPage /></PermissionRoute>} />
          <Route path="staff" element={<PermissionRoute permission="staff.manage"><StaffPage /></PermissionRoute>} />
          <Route path="roles" element={<PermissionRoute permission="roles.manage"><RolesPage /></PermissionRoute>} />
          <Route path="tasks" element={<PermissionRoute permission="tasks.manage"><AdminTasksPage /></PermissionRoute>} />
          <Route path="support" element={<PermissionRoute permission="support.assign"><AdminSupportPage /></PermissionRoute>} />
        </Route>

        {/* Staff Portal Routes */}
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/staff" element={<ProtectedStaffRoot />}>
          <Route index element={<StaffDashboardPage />} />
          <Route path="profile" element={<StaffProfilePage />} />
          <Route path="notifications" element={<StaffNotificationsPage />} />
          <Route path="tasks" element={<PermissionRoute permission="tasks.view_assigned"><StaffTasksPage /></PermissionRoute>} />
          <Route path="orders" element={<PermissionRoute permission="orders.view"><StaffOrdersPage /></PermissionRoute>} />
          <Route path="inventory" element={<PermissionRoute permission="inventory.view"><StaffInventoryPage /></PermissionRoute>} />
          <Route path="products" element={<PermissionRoute permission="products.view"><StaffProductsPage /></PermissionRoute>} />
          <Route path="support" element={<PermissionRoute permission="support.view"><StaffSupportPage /></PermissionRoute>} />
          <Route path="shipments" element={<PermissionRoute permission="shipments.view"><StaffShipmentsPage /></PermissionRoute>} />
          <Route path="activity" element={<PermissionRoute permission="activity.view_own"><StaffActivityPage /></PermissionRoute>} />
          <Route path="reports" element={<PermissionRoute permission="reports.view_operational"><StaffReportsPage /></PermissionRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </>
  );
}
