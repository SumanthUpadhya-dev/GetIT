import { useCallback, useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Pencil, Archive } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { MediaUploader } from '../../components/common/MediaUploader.jsx';
import { listBanners, saveBanner } from '../../services/operationsService.js';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { formatDate } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

const emptyForm = {
  title: '',
  subtitle: '',
  cta_label: '',
  cta_url: '',
  storage_path: '',
  alt_text: '',
  display_order: 0,
  is_active: false,
  starts_at: '',
  ends_at: ''
};

export function BannersPage() {
  const { pushToast } = useToast();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBanners(await listBanners());
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      title: b.title,
      subtitle: b.subtitle || '',
      cta_label: b.cta_label || '',
      cta_url: b.cta_url || '',
      storage_path: b.storage_path || '',
      alt_text: b.alt_text || '',
      display_order: b.display_order || 0,
      is_active: b.is_active,
      starts_at: b.starts_at ? b.starts_at.slice(0, 10) : '',
      ends_at: b.ends_at ? b.ends_at.slice(0, 10) : ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveBanner(
        {
          title: form.title.trim(),
          subtitle: form.subtitle.trim() || null,
          cta_label: form.cta_label.trim() || null,
          cta_url: form.cta_url.trim() || null,
          storage_bucket: 'homepage-banners',
          storage_path: form.storage_path || null,
          alt_text: form.alt_text.trim() || form.title.trim(),
          display_order: Number(form.display_order || 0),
          is_active: form.is_active,
          starts_at: form.starts_at ? `${form.starts_at}T00:00:00Z` : null,
          ends_at: form.ends_at ? `${form.ends_at}T23:59:59Z` : null
        },
        editing?.id || null
      );
      pushToast({ type: 'success', title: editing ? 'Banner updated' : 'Banner created' });
      setModalOpen(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Homepage Banners"
        description="Manage hero and promotional banners stored in homepage-banners. Public storefront rendering is planned for a later phase."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({ ...emptyForm, display_order: banners.length });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
          >
            <Plus className="h-4 w-4" />
            Add Banner
          </button>
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
      ) : banners.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No Homepage Banners Configured"
          description="Upload GetIT hero or campaign imagery and preview banner copy here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {banners.map((b) => {
            const imgUrl = b.storage_path ? getPublicStorageUrl(b.storage_bucket, b.storage_path) : null;
            return (
              <div key={b.id} className="overflow-hidden rounded-3xl border border-sand-200 bg-sand-100/60">
                {imgUrl && (
                  <div className="aspect-[16/9] w-full overflow-hidden bg-sand-200">
                    <img src={imgUrl} alt={b.alt_text || b.title} className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={b.is_active ? 'active' : 'inactive'} />
                        <span className="text-xs font-semibold text-stone-500">Order #{b.display_order}</span>
                      </div>
                      <h2 className="mt-2 text-lg font-extrabold uppercase tracking-tight text-ink">{b.title}</h2>
                      {b.subtitle && <p className="mt-1 text-sm text-ink-soft">{b.subtitle}</p>}
                      <p className="mt-2 text-xs text-stone-500">
                        Schedule: {formatDate(b.starts_at)} → {formatDate(b.ends_at)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold hover:bg-sand-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await saveBanner({ is_archived: true, is_active: false }, b.id);
                        load();
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-sand-50"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Banner' : 'Create Banner'}>
        <form onSubmit={handleSave} className="space-y-4">
          <FormField id="ban-title" label="Headline Title" required>
            <input id="ban-title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={inputClassName} />
          </FormField>
          <FormField id="ban-sub" label="Subtitle">
            <input id="ban-sub" value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} className={inputClassName} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="ban-cta" label="CTA Label">
              <input id="ban-cta" value={form.cta_label} onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))} placeholder="Explore Collection" className={inputClassName} />
            </FormField>
            <FormField id="ban-url" label="CTA Destination Path">
              <input id="ban-url" value={form.cta_url} onChange={(e) => setForm((f) => ({ ...f, cta_url: e.target.value }))} placeholder="/collections/sports" className={inputClassName} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="ban-order" label="Display Order">
              <input id="ban-order" type="number" min="0" value={form.display_order} onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="ban-start" label="Start Date">
              <input id="ban-start" type="date" value={form.starts_at} onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="ban-end" label="End Date">
              <input id="ban-end" type="date" value={form.ends_at} onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>
          <FormField id="ban-alt" label="Alt Text">
            <input id="ban-alt" value={form.alt_text} onChange={(e) => setForm((f) => ({ ...f, alt_text: e.target.value }))} className={inputClassName} />
          </FormField>
          <FormField label="Banner Image (homepage-banners bucket)">
            <MediaUploader
              bucket="homepage-banners"
              folder="banners"
              currentPath={form.storage_path}
              onUploaded={(res) => setForm((f) => ({ ...f, storage_path: res.path }))}
              onClear={() => setForm((f) => ({ ...f, storage_path: '' }))}
            />
          </FormField>
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
            Active Banner
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white">Save Banner</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
