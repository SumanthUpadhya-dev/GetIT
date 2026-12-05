import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { MapPin, Package, Plus, Star, Trash2, User, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  deleteMyAddress,
  listMyAddresses,
  listMyReviews,
  saveMyAddress,
  updateMyProfile
} from '../../services/customerAccountService.js';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { formatDate } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function AccountLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/account', label: 'Overview', icon: User, end: true },
    { to: '/account/profile', label: 'Profile', icon: User },
    { to: '/account/addresses', label: 'Addresses', icon: MapPin },
    { to: '/account/orders', label: 'Orders', icon: Package },
    { to: '/account/reviews', label: 'My Reviews', icon: Star }
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <aside className="rounded-2xl border border-line bg-white p-5 lg:col-span-3 lg:self-start">
        <div className="border-b border-line pb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Customer Account</p>
          <p className="mt-1 truncate text-base font-extrabold text-ink">
            {profile?.full_name || profile?.email}
          </p>
          <p className="truncate text-xs text-stone-500">{profile?.email}</p>
        </div>

        <nav className="mt-4 space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${
                    isActive ? 'bg-ink text-white' : 'text-ink-soft hover:bg-sand-100'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </nav>
      </aside>

      <div className="lg:col-span-9">
        <Outlet />
      </div>
    </div>
  );
}

export function AccountOverviewPage() {
  const { profile } = useAuth();
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-white p-6">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
          Welcome, {profile?.full_name || 'Customer'}
        </h1>
        <p className="mt-1 text-sm text-stone-700">
          Manage your delivery addresses, track orders, and update contact details.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/account/orders" className="rounded-2xl border border-line bg-white p-5 hover:border-ink">
          <Package className="h-5 w-5 text-gold" />
          <p className="mt-3 text-sm font-extrabold text-ink">Order History</p>
          <p className="mt-1 text-xs text-stone-500">Track shipments and inspect item snapshots</p>
        </Link>
        <Link to="/account/addresses" className="rounded-2xl border border-line bg-white p-5 hover:border-ink">
          <MapPin className="h-5 w-5 text-gold" />
          <p className="mt-3 text-sm font-extrabold text-ink">Saved Addresses</p>
          <p className="mt-1 text-xs text-stone-500">Add or set default delivery addresses</p>
        </Link>
        <Link to="/wishlist" className="rounded-2xl border border-line bg-white p-5 hover:border-ink">
          <Star className="h-5 w-5 text-gold" />
          <p className="mt-3 text-sm font-extrabold text-ink">Saved Wishlist</p>
          <p className="mt-1 text-xs text-stone-500">View your private saved products</p>
        </Link>
      </div>
    </div>
  );
}

export function AccountProfilePage() {
  const { profile, refreshAuthorization } = useAuth();
  const { pushToast } = useToast();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyProfile({ fullName, phone });
      await refreshAuthorization();
      pushToast({ type: 'success', title: 'Profile updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-white p-6">
      <h1 className="text-xl font-extrabold uppercase tracking-tight text-ink">Profile Details</h1>
      <form onSubmit={handleSave} className="mt-5 max-w-lg space-y-4">
        <FormField id="prof-email" label="Email (Managed via Auth)">
          <input id="prof-email" disabled value={profile?.email || ''} className={inputClassName} />
        </FormField>
        <FormField id="prof-name" label="Full Name" required>
          <input id="prof-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClassName} />
        </FormField>
        <FormField id="prof-phone" label="Phone Number">
          <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." className={inputClassName} />
        </FormField>
        <button type="submit" disabled={saving} className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}

const emptyAddr = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  address_line_1: '',
  address_line_2: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  is_default: false
};

export function AccountAddressesPage() {
  const { profile } = useAuth();
  const { pushToast } = useToast();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyAddr);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    try {
      setAddresses(await listMyAddresses(profile.id));
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [profile?.id, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(form.pincode.trim())) {
      pushToast({ type: 'error', title: 'Invalid PIN code', message: 'Enter a valid 6-digit Indian PIN code.' });
      return;
    }
    setSaving(true);
    try {
      await saveMyAddress(
        profile.id,
        {
          label: form.label.trim() || 'Home',
          recipient_name: form.recipient_name.trim(),
          phone: form.phone.trim(),
          address_line_1: form.address_line_1.trim(),
          address_line_2: form.address_line_2.trim() || null,
          landmark: form.landmark.trim() || null,
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          country: 'India',
          is_default: form.is_default
        },
        editing?.id || null
      );
      pushToast({ type: 'success', title: editing ? 'Address updated' : 'Address saved' });
      setModalOpen(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-6">
        <div>
          <h1 className="text-xl font-extrabold uppercase tracking-tight text-ink">Delivery Addresses</h1>
          <p className="text-xs text-stone-500">Order snapshots keep historical addresses unchanged.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ ...emptyAddr, is_default: addresses.length === 0 });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Add Address
        </button>
      </div>

      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl border border-line bg-white" />
      ) : addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sand-200 bg-white p-8 text-center text-sm text-stone-500">
          No saved delivery addresses yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="rounded-2xl border border-line bg-white p-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-bold uppercase">
                  {addr.label}
                </span>
                {addr.is_default && <StatusBadge status="active" label="Default" />}
              </div>
              <p className="mt-2 font-bold text-ink">{addr.recipient_name}</p>
              <p className="text-xs text-stone-700">{addr.phone}</p>
              <p className="mt-1 text-xs text-stone-700">{addr.address_line_1}</p>
              <p className="text-xs text-stone-500">
                {addr.city}, {addr.state} — {addr.pincode}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(addr);
                    setForm({
                      label: addr.label,
                      recipient_name: addr.recipient_name,
                      phone: addr.phone,
                      address_line_1: addr.address_line_1,
                      address_line_2: addr.address_line_2 || '',
                      landmark: addr.landmark || '',
                      city: addr.city,
                      state: addr.state,
                      pincode: addr.pincode,
                      is_default: addr.is_default
                    });
                    setModalOpen(true);
                  }}
                  className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-sand-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteMyAddress(profile.id, addr.id);
                    load();
                  }}
                  aria-label="Delete address"
                  className="rounded-lg border border-line p-1.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Address' : 'Add Delivery Address'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="a-lbl" label="Label">
              <input id="a-lbl" value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="Home / Work" className={inputClassName} />
            </FormField>
            <FormField id="a-rec" label="Recipient Name" required>
              <input id="a-rec" required value={form.recipient_name} onChange={(e) => setForm((f) => ({ ...f, recipient_name: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="a-ph" label="Phone" required>
              <input id="a-ph" required value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>
          <FormField id="a-l1" label="Address Line 1" required>
            <input id="a-l1" required value={form.address_line_1} onChange={(e) => setForm((f) => ({ ...f, address_line_1: e.target.value }))} className={inputClassName} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="a-l2" label="Address Line 2">
              <input id="a-l2" value={form.address_line_2} onChange={(e) => setForm((f) => ({ ...f, address_line_2: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="a-land" label="Landmark">
              <input id="a-land" value={form.landmark} onChange={(e) => setForm((f) => ({ ...f, landmark: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="a-city" label="City" required>
              <input id="a-city" required value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="a-state" label="State" required>
              <input id="a-state" required value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="a-pin" label="PIN Code (6 digits)" required>
              <input id="a-pin" required maxLength={6} value={form.pincode} onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold">
            <input type="checkbox" checked={form.is_default} onChange={(e) => setForm((f) => ({ ...f, is_default: e.target.checked }))} />
            Set as default delivery address
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">Save Address</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AccountReviewsPage() {
  const { profile } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    listMyReviews(profile.id)
      .then(setReviews)
      .finally(() => setLoading(false));
  }, [profile?.id]);

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-white p-6">
      <h1 className="text-xl font-extrabold uppercase tracking-tight text-ink">My Reviews</h1>
      {loading ? (
        <div className="h-24 animate-pulse rounded-xl bg-sand-50" />
      ) : reviews.length === 0 ? (
        <p className="text-sm text-stone-500">You have not submitted any product reviews yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {reviews.map((r) => (
            <li key={r.id} className="py-3.5 text-sm">
              <div className="flex items-center justify-between">
                <Link to={`/products/${r.products?.slug}`} className="font-bold text-ink hover:underline">
                  {r.products?.name || 'Product'}
                </Link>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-xs font-semibold text-gold">{r.rating} / 5 — {r.title}</p>
              <p className="mt-1 text-xs text-stone-700">{r.body}</p>
              <p className="mt-1 text-[11px] text-stone-500">{formatDate(r.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
