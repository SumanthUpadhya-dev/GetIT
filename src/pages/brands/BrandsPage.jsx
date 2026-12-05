import { useCallback, useEffect, useState } from 'react';
import { Plus, Tag, Pencil, Archive } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { MediaUploader } from '../../components/common/MediaUploader.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { listBrands, saveBrand } from '../../services/catalogService.js';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { slugify } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

const emptyForm = {
  name: '',
  slug: '',
  description: '',
  website_url: '',
  logo_bucket: 'brand-assets',
  logo_path: '',
  status: 'active'
};

export function BrandsPage() {
  const { pushToast } = useToast();
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listBrands({ search, status, page, pageSize: 20 });
      setRows(res.rows);
      setCount(res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (brand) => {
    setEditing(brand);
    setForm({
      name: brand.name || '',
      slug: brand.slug || '',
      description: brand.description || '',
      website_url: brand.website_url || '',
      logo_bucket: brand.logo_bucket || 'brand-assets',
      logo_path: brand.logo_path || '',
      status: brand.status || 'active'
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      pushToast({ type: 'error', title: 'Validation', message: 'Brand name is required.' });
      return;
    }
    setSaving(true);
    try {
      await saveBrand(
        {
          name: form.name.trim(),
          slug: (form.slug.trim() || slugify(form.name)),
          description: form.description.trim() || null,
          website_url: form.website_url.trim() || null,
          logo_bucket: 'brand-assets',
          logo_path: form.logo_path || null,
          status: form.status
        },
        editing?.id || null
      );
      pushToast({
        type: 'success',
        title: editing ? 'Brand updated' : 'Brand created',
        message: form.name.trim()
      });
      setModalOpen(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setSaving(true);
    try {
      await saveBrand({ status: 'archived' }, archiveTarget.id);
      pushToast({ type: 'success', title: 'Brand archived', message: archiveTarget.name });
      setArchiveTarget(null);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Archive failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Brand',
      render: (row) => {
        const logoUrl = row.logo_path ? getPublicStorageUrl(row.logo_bucket || 'brand-assets', row.logo_path) : null;
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-sand-50">
              {logoUrl ? (
                <img src={logoUrl} alt={row.name} className="h-full w-full object-contain p-1" />
              ) : (
                <Tag className="h-4 w-4 text-stone-500" />
              )}
            </div>
            <div>
              <p className="font-bold text-ink">{row.name}</p>
              <p className="text-xs text-stone-500">{row.slug}</p>
            </div>
          </div>
        );
      }
    },
    {
      key: 'website_url',
      header: 'Website',
      render: (row) =>
        row.website_url ? (
          <span className="text-xs text-ink-soft underline">{row.website_url}</span>
        ) : (
          <span className="text-xs text-stone-500">—</span>
        )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-sand-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          {row.status !== 'archived' && (
            <button
              type="button"
              onClick={() => setArchiveTarget(row)}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-sand-50"
            >
              <Archive className="h-3.5 w-3.5" />
              Archive
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Brands"
        description="Manage footwear and clothing brands. Historical product references are preserved via archival."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
          >
            <Plus className="h-4 w-4" />
            Add Brand
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search brands..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={Tag}
        emptyTitle="No Brands Found"
        emptyDescription="Add your first footwear or clothing brand to begin building the GetIT catalogue."
        filters={
          <select
            aria-label="Filter brands by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Brand' : 'Create Brand'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="brand-name" label="Brand Name" required>
              <input
                id="brand-name"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    name: e.target.value,
                    slug: editing ? f.slug : slugify(e.target.value)
                  }))
                }
                className={inputClassName}
              />
            </FormField>
            <FormField id="brand-slug" label="Slug" required>
              <input
                id="brand-slug"
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="brand-url" label="Website URL">
              <input
                id="brand-url"
                type="url"
                value={form.website_url}
                onChange={(e) => setForm((f) => ({ ...f, website_url: e.target.value }))}
                placeholder="https://example.com"
                className={inputClassName}
              />
            </FormField>
            <FormField id="brand-status" label="Status">
              <select
                id="brand-status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className={inputClassName}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>
          </div>

          <FormField id="brand-desc" label="Description">
            <textarea
              id="brand-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={inputClassName}
            />
          </FormField>

          <FormField label="Brand Logo (brand-assets bucket)">
            <MediaUploader
              bucket="brand-assets"
              folder="brands"
              currentPath={form.logo_path}
              onUploaded={(res) => setForm((f) => ({ ...f, logo_path: res.path }))}
              onClear={() => setForm((f) => ({ ...f, logo_path: '' }))}
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink hover:bg-sand-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Brand'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Archive Brand"
        message={`Archive "${archiveTarget?.name}"? Existing products and historical orders remain intact.`}
        confirmLabel="Archive"
        loading={saving}
      />
    </div>
  );
}
