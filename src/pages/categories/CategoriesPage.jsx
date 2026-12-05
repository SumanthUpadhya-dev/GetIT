import { useCallback, useEffect, useMemo, useState } from 'react';
import { FolderTree, Plus, Pencil, Archive, ArrowUp, ArrowDown } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { MediaUploader } from '../../components/common/MediaUploader.jsx';
import { listCategories, saveCategory } from '../../services/catalogService.js';
import { slugify } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

const emptyForm = {
  name: '',
  slug: '',
  parent_id: '',
  description: '',
  image_path: '',
  display_order: 0,
  is_active: true
};

export function CategoriesPage() {
  const { pushToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [includeArchived, setIncludeArchived] = useState(false);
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
      const data = await listCategories({ includeArchived });
      setCategories(data);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [includeArchived]);

  useEffect(() => {
    load();
  }, [load]);

  const orderedRows = useMemo(() => {
    const byParent = new Map();
    categories.forEach((cat) => {
      const key = cat.parent_id || 'root';
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key).push(cat);
    });

    const result = [];
    const visit = (parentId, depth) => {
      const list = byParent.get(parentId) || [];
      list.forEach((item) => {
        result.push({ ...item, depth });
        visit(item.id, depth + 1);
      });
    };
    visit('root', 0);
    return result;
  }, [categories]);

  const invalidParentIds = useMemo(() => {
    if (!editing) return new Set();
    const blocked = new Set([editing.id]);
    let added = true;
    while (added) {
      added = false;
      categories.forEach((c) => {
        if (c.parent_id && blocked.has(c.parent_id) && !blocked.has(c.id)) {
          blocked.add(c.id);
          added = true;
        }
      });
    }
    return blocked;
  }, [editing, categories]);

  const openCreate = (parentId = '') => {
    setEditing(null);
    setForm({ ...emptyForm, parent_id: parentId, display_order: categories.length });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      parent_id: cat.parent_id || '',
      description: cat.description || '',
      image_path: cat.image_path || '',
      display_order: cat.display_order || 0,
      is_active: cat.is_active
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      pushToast({ type: 'error', title: 'Validation', message: 'Category name is required.' });
      return;
    }
    setSaving(true);
    try {
      await saveCategory(
        {
          name: form.name.trim(),
          slug: form.slug.trim() || slugify(form.name),
          parent_id: form.parent_id || null,
          description: form.description.trim() || null,
          image_bucket: 'category-images',
          image_path: form.image_path || null,
          display_order: Number(form.display_order || 0),
          is_active: form.is_active
        },
        editing?.id || null
      );
      pushToast({ type: 'success', title: editing ? 'Category updated' : 'Category created' });
      setModalOpen(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const adjustOrder = async (cat, delta) => {
    try {
      await saveCategory({ display_order: Math.max(0, (cat.display_order || 0) + delta) }, cat.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Reorder failed', message: getReadableErrorMessage(err) });
    }
  };

  const toggleArchive = async (cat) => {
    try {
      await saveCategory({ is_archived: !cat.is_archived, is_active: cat.is_archived }, cat.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    }
  };

  return (
    <div>
      <PageHeader
        title="Categories & Subcategories"
        description="Configurable taxonomy for GetIT footwear and clothing. Categories remain decoupled from hard-coded storefront assumptions."
        actions={
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="h-4 w-4 rounded border-line"
              />
              Show archived
            </label>
            <button
              type="button"
              onClick={() => openCreate('')}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
            >
              <Plus className="h-4 w-4" />
              Add Category
            </button>
          </div>
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2 rounded-2xl border border-line bg-white p-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-12 animate-pulse rounded-xl bg-sand-50" />
          ))}
        </div>
      ) : orderedRows.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No Categories Created Yet"
          description="Create top-level categories (e.g. Sports, Dailywear, Training, Lifestyle) and subcategories once taxonomy decisions are confirmed."
          action={
            <button
              type="button"
              onClick={() => openCreate('')}
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white"
            >
              Create First Category
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-sand-50/70 text-[11px] font-bold uppercase tracking-wider text-stone-700">
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orderedRows.map((cat) => (
                <tr key={cat.id} className="hover:bg-sand-50/50">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2" style={{ paddingLeft: `${cat.depth * 22}px` }}>
                      {cat.depth > 0 && <span className="text-stone-500">↳</span>}
                      <span className="font-bold text-ink">{cat.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-stone-500">{cat.slug}</td>
                  <td className="px-4 py-3.5">
                    <div className="inline-flex items-center gap-1">
                      <span className="w-6 text-xs font-semibold">{cat.display_order}</span>
                      <button
                        type="button"
                        aria-label={`Move ${cat.name} up`}
                        onClick={() => adjustOrder(cat, -1)}
                        className="rounded p-1 hover:bg-sand-100"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${cat.name} down`}
                        onClick={() => adjustOrder(cat, 1)}
                        className="rounded p-1 hover:bg-sand-100"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge
                      status={cat.is_archived ? 'archived' : cat.is_active ? 'active' : 'inactive'}
                    />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openCreate(cat.id)}
                        className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
                      >
                        + Subcategory
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchive(cat)}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-sand-50"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        {cat.is_archived ? 'Restore' : 'Archive'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cat-name" label="Category Name" required>
              <input
                id="cat-name"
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
            <FormField id="cat-slug" label="Slug" required>
              <input
                id="cat-slug"
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cat-parent" label="Parent Category">
              <select
                id="cat-parent"
                value={form.parent_id}
                onChange={(e) => setForm((f) => ({ ...f, parent_id: e.target.value }))}
                className={inputClassName}
              >
                <option value="">None (Top-level)</option>
                {categories
                  .filter((c) => !invalidParentIds.has(c.id))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </FormField>
            <FormField id="cat-order" label="Display Order">
              <input
                id="cat-order"
                type="number"
                min="0"
                value={form.display_order}
                onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <FormField id="cat-desc" label="Description">
            <textarea
              id="cat-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={inputClassName}
            />
          </FormField>

          <FormField label="Category Image (category-images bucket)">
            <MediaUploader
              bucket="category-images"
              folder="categories"
              currentPath={form.image_path}
              onUploaded={(res) => setForm((f) => ({ ...f, image_path: res.path }))}
              onClear={() => setForm((f) => ({ ...f, image_path: '' }))}
            />
          </FormField>

          <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-line"
            />
            Active category
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
