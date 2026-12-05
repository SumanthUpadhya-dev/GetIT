import { useCallback, useEffect, useState } from 'react';
import { Settings, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { MediaUploader } from '../../components/common/MediaUploader.jsx';
import { getStoreSettings, saveStoreSettings } from '../../services/taxService.js';
import { GSTIN_REGEX } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

export function SettingsPage() {
  const { pushToast } = useToast();
  const [settingsId, setSettingsId] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStoreSettings();
      setSettingsId(data.id);
      setForm({
        store_name: data.store_name || 'GetIT',
        legal_name: data.legal_name || '',
        support_email: data.support_email || '',
        support_phone: data.support_phone || '',
        business_address: data.business_address || '',
        city: data.city || '',
        state: data.state || '',
        state_code: data.state_code || '',
        pincode: data.pincode || '',
        logo_path: data.logo_path || '',
        gstin: data.gstin || '',
        gst_registration_status: data.gst_registration_status || 'unconfigured',
        invoice_prefix: data.invoice_prefix || '',
        operating_model_status: data.operating_model_status || 'pending_owner_decision',
        instagram: data.social_links?.instagram || '',
        youtube: data.social_links?.youtube || '',
        return_policy: data.policy_content?.return_policy || '',
        privacy_policy: data.policy_content?.privacy_policy || ''
      });
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    const gstin = form.gstin.trim().toUpperCase();
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      pushToast({ type: 'error', title: 'Invalid GSTIN', message: 'Enter a valid 15-character Indian GSTIN.' });
      return;
    }

    setSaving(true);
    try {
      await saveStoreSettings(settingsId, {
        store_name: form.store_name.trim(),
        legal_name: form.legal_name.trim() || null,
        support_email: form.support_email.trim() || null,
        support_phone: form.support_phone.trim() || null,
        business_address: form.business_address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        state_code: form.state_code.trim() || null,
        pincode: form.pincode.trim() || null,
        logo_bucket: 'brand-assets',
        logo_path: form.logo_path || null,
        gstin: gstin || null,
        gst_registration_status: form.gst_registration_status,
        invoice_prefix: form.invoice_prefix.trim() || null,
        operating_model_status: form.operating_model_status,
        social_links: {
          instagram: form.instagram.trim() || null,
          youtube: form.youtube.trim() || null
        },
        policy_content: {
          return_policy: form.return_policy.trim() || null,
          privacy_policy: form.privacy_policy.trim() || null
        }
      });
      pushToast({ type: 'success', title: 'Website & Business Settings Saved' });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-2xl border border-line bg-white" />;
  if (error) return <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-6 text-sm text-danger">{error}</div>;

  return (
    <div>
      <PageHeader
        title="Website & Business Settings"
        description="Structured store profile, verified support contacts, GST registration fields, and policy content. Never store API secrets here."
      />

      {form && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-ink">
              <Settings className="h-4 w-4" />
              Store Identity & Contacts
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="st-name" label="Store Display Name" required>
                <input id="st-name" required value={form.store_name} onChange={(e) => setForm((f) => ({ ...f, store_name: e.target.value }))} className={inputClassName} />
              </FormField>
              <FormField id="st-legal" label="Legal Entity Name">
                <input id="st-legal" value={form.legal_name} onChange={(e) => setForm((f) => ({ ...f, legal_name: e.target.value }))} placeholder="Pending owner confirmation" className={inputClassName} />
              </FormField>
              <FormField id="st-email" label="Verified Support Email">
                <input id="st-email" type="email" value={form.support_email} onChange={(e) => setForm((f) => ({ ...f, support_email: e.target.value }))} className={inputClassName} />
              </FormField>
              <FormField id="st-phone" label="Verified Support Phone">
                <input id="st-phone" value={form.support_phone} onChange={(e) => setForm((f) => ({ ...f, support_phone: e.target.value }))} className={inputClassName} />
              </FormField>
            </div>

            <FormField label="Custom Store Logo (brand-assets bucket; defaults to supplied GetIT emblem)">
              <MediaUploader
                bucket="brand-assets"
                folder="store"
                currentPath={form.logo_path}
                onUploaded={(res) => setForm((f) => ({ ...f, logo_path: res.path }))}
                onClear={() => setForm((f) => ({ ...f, logo_path: '' }))}
              />
            </FormField>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Registered Business Address & GST Profile
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="st-gst-status" label="GST Registration Status">
                <select id="st-gst-status" value={form.gst_registration_status} onChange={(e) => setForm((f) => ({ ...f, gst_registration_status: e.target.value }))} className={inputClassName}>
                  <option value="unconfigured">Unconfigured</option>
                  <option value="registered">Regular GST Registered</option>
                  <option value="composition">Composition Scheme</option>
                  <option value="unregistered">Unregistered</option>
                </select>
              </FormField>
              <FormField id="st-gstin" label="GSTIN (15-char)">
                <input id="st-gstin" value={form.gstin} onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))} className={inputClassName} />
              </FormField>
              <FormField id="st-prefix" label="Approved Invoice Prefix">
                <input id="st-prefix" value={form.invoice_prefix} onChange={(e) => setForm((f) => ({ ...f, invoice_prefix: e.target.value }))} placeholder="Pending tax approval" className={inputClassName} />
              </FormField>
            </div>

            <FormField id="st-addr" label="Registered Address">
              <input id="st-addr" value={form.business_address} onChange={(e) => setForm((f) => ({ ...f, business_address: e.target.value }))} className={inputClassName} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-4">
              <FormField id="st-city" label="City">
                <input id="st-city" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className={inputClassName} />
              </FormField>
              <FormField id="st-state" label="State">
                <input id="st-state" value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} className={inputClassName} />
              </FormField>
              <FormField id="st-scode" label="GST State Code">
                <input id="st-scode" value={form.state_code} onChange={(e) => setForm((f) => ({ ...f, state_code: e.target.value }))} placeholder="e.g. 27" className={inputClassName} />
              </FormField>
              <FormField id="st-pin" label="PIN Code">
                <input id="st-pin" value={form.pincode} onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))} className={inputClassName} />
              </FormField>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Approved Policies & Social Links
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="st-ig" label="Instagram URL">
                <input id="st-ig" type="url" value={form.instagram} onChange={(e) => setForm((f) => ({ ...f, instagram: e.target.value }))} className={inputClassName} />
              </FormField>
              <FormField id="st-yt" label="YouTube URL">
                <input id="st-yt" type="url" value={form.youtube} onChange={(e) => setForm((f) => ({ ...f, youtube: e.target.value }))} className={inputClassName} />
              </FormField>
            </div>
            <FormField id="st-ret" label="Approved Return & Exchange Policy Summary">
              <textarea id="st-ret" rows={3} value={form.return_policy} onChange={(e) => setForm((f) => ({ ...f, return_policy: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="st-priv" label="Approved Privacy Summary">
              <textarea id="st-priv" rows={3} value={form.privacy_policy} onChange={(e) => setForm((f) => ({ ...f, privacy_policy: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Website Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
