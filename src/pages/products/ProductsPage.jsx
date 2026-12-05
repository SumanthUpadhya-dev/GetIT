import { useCallback, useEffect, useState } from 'react';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Star,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { MediaUploader } from '../../components/common/MediaUploader.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import {
  addProductImage,
  deleteDraftProduct,
  getProductDetail,
  listActiveBrands,
  listAttributes,
  listCategories,
  listProducts,
  removeProductImage,
  reorderProductImage,
  saveProduct,
  saveVariant,
  setPrimaryProductImage
} from '../../services/catalogService.js';
import { listTaxCodes } from '../../services/taxService.js';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { calcDiscountPercent, formatINR, paiseToRupeesInput, rupeesToPaise } from '../../lib/money.js';
import { slugify } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const emptyProductForm = {
  product_code: '',
  name: '',
  slug: '',
  description: '',
  brand_id: '',
  category_id: '',
  tax_code_id: '',
  product_type: 'footwear',
  mrp_inr: '',
  selling_inr: '',
  sale_inr: '',
  status: 'draft',
  approval_status: 'not_required',
  is_featured: false
};

const emptyVariantForm = {
  sku: '',
  variant_label: '',
  mrp_inr: '',
  selling_inr: '',
  sale_inr: '',
  low_stock_threshold: 5,
  is_active: true,
  attributeValueIds: []
};

export function ProductsPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canCreate = hasPermission('products.create');
  const canUpdate = hasPermission('products.update');
  const canDelete = hasPermission('products.delete');
  const canApprove = hasPermission('products.approve');

  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [taxCodes, setTaxCodes] = useState([]);
  const [attributes, setAttributes] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [editingDetail, setEditingDetail] = useState(null);
  const [form, setForm] = useState(emptyProductForm);
  const [variantForm, setVariantForm] = useState(emptyVariantForm);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [imageAlt, setImageAlt] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadLookups = useCallback(async () => {
    try {
      const [b, c, t, a] = await Promise.all([
        listActiveBrands().catch(() => []),
        listCategories().catch(() => []),
        listTaxCodes().catch(() => []),
        listAttributes().catch(() => [])
      ]);
      setBrands(b);
      setCategories(c);
      setTaxCodes(t);
      setAttributes(a);
    } catch {
      // Optional lookups handled per permission.
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listProducts({ search, status, page, pageSize: 20 });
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
    loadLookups();
  }, [load, loadLookups]);

  const openCreate = () => {
    setEditingDetail(null);
    setForm(emptyProductForm);
    setVariantForm(emptyVariantForm);
    setEditingVariantId(null);
    setActiveTab('basic');
    setModalOpen(true);
  };

  const refreshEditingDetail = async (productId) => {
    const detail = await getProductDetail(productId);
    setEditingDetail(detail);
    setForm({
      product_code: detail.product_code || '',
      name: detail.name || '',
      slug: detail.slug || '',
      description: detail.description || '',
      brand_id: detail.brand_id || '',
      category_id: detail.category_id || '',
      tax_code_id: detail.tax_code_id || '',
      product_type: detail.product_type || 'footwear',
      mrp_inr: paiseToRupeesInput(detail.mrp_paise),
      selling_inr: paiseToRupeesInput(detail.selling_price_paise),
      sale_inr: detail.sale_price_paise !== null ? paiseToRupeesInput(detail.sale_price_paise) : '',
      status: detail.status || 'draft',
      approval_status: detail.approval_status || 'not_required',
      is_featured: Boolean(detail.is_featured)
    });
  };

  const openEdit = async (row) => {
    setActiveTab('basic');
    setVariantForm(emptyVariantForm);
    setEditingVariantId(null);
    setModalOpen(true);
    try {
      await refreshEditingDetail(row.id);
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    let mrpPaise, sellingPaise, salePaise;
    try {
      mrpPaise = rupeesToPaise(form.mrp_inr);
      sellingPaise = rupeesToPaise(form.selling_inr);
      salePaise = form.sale_inr.trim() ? rupeesToPaise(form.sale_inr) : null;
    } catch (err) {
      pushToast({ type: 'error', title: 'Invalid price', message: err.message });
      return;
    }
    if (mrpPaise === null || sellingPaise === null) {
      pushToast({ type: 'error', title: 'Validation', message: 'MRP and Selling Price are required.' });
      return;
    }
    if (sellingPaise > mrpPaise) {
      pushToast({ type: 'error', title: 'Price Rule', message: 'Selling price cannot exceed MRP.' });
      return;
    }
    if (salePaise !== null && salePaise > sellingPaise) {
      pushToast({ type: 'error', title: 'Price Rule', message: 'Sale price cannot exceed Selling price.' });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveProduct(
        {
          product_code: form.product_code.trim().toUpperCase(),
          name: form.name.trim(),
          slug: form.slug.trim() || slugify(form.name),
          description: form.description.trim() || null,
          brand_id: form.brand_id || null,
          category_id: form.category_id || null,
          tax_code_id: form.tax_code_id || null,
          product_type: form.product_type,
          mrp_paise: mrpPaise,
          selling_price_paise: sellingPaise,
          sale_price_paise: salePaise,
          status: form.status,
          approval_status: form.approval_status,
          is_featured: form.is_featured
        },
        editingDetail?.id || null
      );
      pushToast({ type: 'success', title: editingDetail ? 'Product updated' : 'Product created' });
      await refreshEditingDetail(saved.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVariant = async (e) => {
    e.preventDefault();
    if (!editingDetail?.id) return;
    let mrpPaise = null,
      sellingPaise = null,
      salePaise = null;
    try {
      if (variantForm.mrp_inr.trim()) mrpPaise = rupeesToPaise(variantForm.mrp_inr);
      if (variantForm.selling_inr.trim()) sellingPaise = rupeesToPaise(variantForm.selling_inr);
      if (variantForm.sale_inr.trim()) salePaise = rupeesToPaise(variantForm.sale_inr);
    } catch (err) {
      pushToast({ type: 'error', title: 'Invalid variant price', message: err.message });
      return;
    }

    setSaving(true);
    try {
      await saveVariant(
        {
          product_id: editingDetail.id,
          sku: variantForm.sku.trim().toUpperCase(),
          variant_label: variantForm.variant_label.trim(),
          mrp_paise: mrpPaise,
          selling_price_paise: sellingPaise,
          sale_price_paise: salePaise,
          low_stock_threshold: Number(variantForm.low_stock_threshold || 5),
          is_active: variantForm.is_active
        },
        variantForm.attributeValueIds,
        editingVariantId
      );
      pushToast({ type: 'success', title: editingVariantId ? 'Variant updated' : 'Variant added' });
      setVariantForm(emptyVariantForm);
      setEditingVariantId(null);
      await refreshEditingDetail(editingDetail.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Variant error', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDraft = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDraftProduct(deleteTarget.id, deleteTarget.name);
      pushToast({ type: 'success', title: 'Draft deleted', message: deleteTarget.name });
      setDeleteTarget(null);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (row) => {
        const imgs = [...(row.product_images || [])].sort(
          (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
        );
        const thumb = imgs[0] ? getPublicStorageUrl(imgs[0].storage_bucket, imgs[0].storage_path) : null;
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-sand-50">
              {thumb ? (
                <img src={thumb} alt={row.name} className="h-full w-full object-contain" />
              ) : (
                <ImageIcon className="h-4 w-4 text-stone-500" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-bold text-ink">{row.name}</p>
              <p className="text-xs text-stone-500">
                {row.product_code} • {row.brands?.name || 'Unbranded'} •{' '}
                {row.categories?.name || 'Uncategorized'}
              </p>
            </div>
          </div>
        );
      }
    },
    {
      key: 'pricing',
      header: 'MRP / Selling (INR)',
      render: (row) => {
        const effective = row.sale_price_paise ?? row.selling_price_paise;
        const pct = calcDiscountPercent(row.mrp_paise, effective);
        return (
          <div>
            <p className="font-bold text-ink">{formatINR(effective)}</p>
            <p className="text-xs text-stone-500">
              MRP {formatINR(row.mrp_paise)} {pct > 0 ? `(${pct}% off)` : ''}
            </p>
          </div>
        );
      }
    },
    {
      key: 'variants',
      header: 'Variants',
      render: (row) => (
        <span className="text-xs font-semibold text-ink-soft">
          {(row.product_variants || []).length} SKU(s)
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={row.status} />
          {row.approval_status !== 'not_required' && (
            <StatusBadge status={row.approval_status} label={`Approval: ${row.approval_status}`} />
          )}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          {canUpdate && (
            <button
              type="button"
              onClick={() => openEdit(row)}
              className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Manage
            </button>
          )}
          {canDelete && row.status === 'draft' && (
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              aria-label={`Delete draft ${row.name}`}
              className="rounded-lg border border-line p-1.5 text-danger hover:bg-danger-soft"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Products & Variants"
        description="Manage catalogue products, INR pricing (integer paise), size/colour variants, and multi-image Storage galleries."
        actions={
          canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          )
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
        searchPlaceholder="Search product name or code..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={Package}
        emptyTitle="No Products Listed"
        emptyDescription="Create your first footwear or clothing product, then add SKUs and upload images."
        filters={
          <select
            aria-label="Filter products by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDetail ? `Manage: ${editingDetail.name}` : 'Create Product'}
        subtitle="Save basic product details first to unlock variant SKUs and multi-image gallery uploads."
        maxWidth="max-w-4xl"
      >
        <div className="mb-5 flex flex-wrap gap-2 border-b border-line pb-3">
          {[
            { id: 'basic', label: '1. Details & Pricing' },
            { id: 'variants', label: `2. Variants (${editingDetail?.product_variants?.length || 0})`, disabled: !editingDetail },
            { id: 'images', label: `3. Images (${editingDetail?.product_images?.length || 0})`, disabled: !editingDetail }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={tab.disabled}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                activeTab === tab.id
                  ? 'bg-ink text-white'
                  : 'bg-sand-100 text-ink-soft hover:bg-sand-200 disabled:opacity-40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'basic' && (
          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="prod-code" label="Product Code" required>
                <input
                  id="prod-code"
                  required
                  value={form.product_code}
                  onChange={(e) => setForm((f) => ({ ...f, product_code: e.target.value }))}
                  placeholder="GET-SHOE-001"
                  className={inputClassName}
                />
              </FormField>
              <FormField id="prod-name" label="Product Name" required>
                <input
                  id="prod-name"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      name: e.target.value,
                      slug: editingDetail ? f.slug : slugify(e.target.value)
                    }))
                  }
                  className={inputClassName}
                />
              </FormField>
              <FormField id="prod-slug" label="Slug" required>
                <input
                  id="prod-slug"
                  required
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                  className={inputClassName}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <FormField id="prod-type" label="Product Type">
                <select
                  id="prod-type"
                  value={form.product_type}
                  onChange={(e) => setForm((f) => ({ ...f, product_type: e.target.value }))}
                  className={inputClassName}
                >
                  <option value="footwear">Footwear</option>
                  <option value="clothing">Clothing</option>
                  <option value="accessory">Accessory</option>
                  <option value="other">Other</option>
                </select>
              </FormField>
              <FormField id="prod-brand" label="Brand">
                <select
                  id="prod-brand"
                  value={form.brand_id}
                  onChange={(e) => setForm((f) => ({ ...f, brand_id: e.target.value }))}
                  className={inputClassName}
                >
                  <option value="">Select Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="prod-cat" label="Category">
                <select
                  id="prod-cat"
                  value={form.category_id}
                  onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                  className={inputClassName}
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="prod-hsn" label="HSN Tax Code">
                <select
                  id="prod-hsn"
                  value={form.tax_code_id}
                  onChange={(e) => setForm((f) => ({ ...f, tax_code_id: e.target.value }))}
                  className={inputClassName}
                >
                  <option value="">Unassigned</option>
                  {taxCodes.map((t) => (
                    <option key={t.id} value={t.id}>{t.hsn_code} — {t.description}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="prod-mrp" label="MRP (INR)" required hint="Converted to integer paise">
                <input
                  id="prod-mrp"
                  required
                  value={form.mrp_inr}
                  onChange={(e) => setForm((f) => ({ ...f, mrp_inr: e.target.value }))}
                  placeholder="4999.00"
                  className={inputClassName}
                />
              </FormField>
              <FormField id="prod-selling" label="Selling Price (INR)" required>
                <input
                  id="prod-selling"
                  required
                  value={form.selling_inr}
                  onChange={(e) => setForm((f) => ({ ...f, selling_inr: e.target.value }))}
                  placeholder="4499.00"
                  className={inputClassName}
                />
              </FormField>
              <FormField id="prod-sale" label="Offer / Sale Price (INR)">
                <input
                  id="prod-sale"
                  value={form.sale_inr}
                  onChange={(e) => setForm((f) => ({ ...f, sale_inr: e.target.value }))}
                  placeholder="Optional"
                  className={inputClassName}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="prod-status" label="Listing Status">
                <select
                  id="prod-status"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  className={inputClassName}
                >
                  <option value="draft">Draft</option>
                  <option value="pending_approval">Pending Approval</option>
                  <option value="active">Active (Published)</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
              </FormField>
              <FormField id="prod-approval" label="Approval Status">
                <select
                  id="prod-approval"
                  disabled={!canApprove}
                  value={form.approval_status}
                  onChange={(e) => setForm((f) => ({ ...f, approval_status: e.target.value }))}
                  className={inputClassName}
                >
                  <option value="not_required">Not Required</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </FormField>
            </div>

            <FormField id="prod-desc" label="Description">
              <textarea
                id="prod-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className={inputClassName}
              />
            </FormField>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">
                Close
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50">
                {saving ? 'Saving...' : editingDetail ? 'Update Product' : 'Create Product'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'variants' && editingDetail && (
          <div className="space-y-6">
            <form onSubmit={handleSaveVariant} className="space-y-4 rounded-2xl border border-line bg-sand-50/60 p-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                {editingVariantId ? 'Edit Variant' : 'Add Sellable Variant / SKU'}
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <FormField id="var-sku" label="Unique SKU" required>
                  <input
                    id="var-sku"
                    required
                    value={variantForm.sku}
                    onChange={(e) => setVariantForm((v) => ({ ...v, sku: e.target.value }))}
                    placeholder="GET-RUN-BLK-UK9"
                    className={inputClassName}
                  />
                </FormField>
                <FormField id="var-label" label="Variant Label" required>
                  <input
                    id="var-label"
                    required
                    value={variantForm.variant_label}
                    onChange={(e) => setVariantForm((v) => ({ ...v, variant_label: e.target.value }))}
                    placeholder="Black / UK 9"
                    className={inputClassName}
                  />
                </FormField>
                <FormField id="var-thresh" label="Low-Stock Threshold">
                  <input
                    id="var-thresh"
                    type="number"
                    min="0"
                    value={variantForm.low_stock_threshold}
                    onChange={(e) => setVariantForm((v) => ({ ...v, low_stock_threshold: e.target.value }))}
                    className={inputClassName}
                  />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField id="var-mrp" label="Override MRP (INR)">
                  <input id="var-mrp" value={variantForm.mrp_inr} onChange={(e) => setVariantForm((v) => ({ ...v, mrp_inr: e.target.value }))} placeholder="Optional" className={inputClassName} />
                </FormField>
                <FormField id="var-sell" label="Override Selling (INR)">
                  <input id="var-sell" value={variantForm.selling_inr} onChange={(e) => setVariantForm((v) => ({ ...v, selling_inr: e.target.value }))} placeholder="Optional" className={inputClassName} />
                </FormField>
                <FormField id="var-sale" label="Override Sale (INR)">
                  <input id="var-sale" value={variantForm.sale_inr} onChange={(e) => setVariantForm((v) => ({ ...v, sale_inr: e.target.value }))} placeholder="Optional" className={inputClassName} />
                </FormField>
              </div>

              {attributes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                    Assign Attributes (Sizes / Colours)
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {attributes.map((attr) => (
                      <div key={attr.id} className="rounded-xl border border-line bg-white p-3">
                        <p className="mb-2 text-xs font-bold text-ink">{attr.name}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(attr.attribute_values || []).map((val) => {
                            const selected = variantForm.attributeValueIds.includes(val.id);
                            return (
                              <button
                                key={val.id}
                                type="button"
                                onClick={() =>
                                  setVariantForm((v) => ({
                                    ...v,
                                    attributeValueIds: selected
                                      ? v.attributeValueIds.filter((id) => id !== val.id)
                                      : [...v.attributeValueIds, val.id]
                                  }))
                                }
                                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                                  selected
                                    ? 'border-ink bg-ink text-white'
                                    : 'border-line bg-paper text-ink-soft hover:bg-sand-100'
                                }`}
                              >
                                {val.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={variantForm.is_active}
                    onChange={(e) => setVariantForm((v) => ({ ...v, is_active: e.target.checked }))}
                  />
                  Active Variant
                </label>
                <div className="flex gap-2">
                  {editingVariantId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVariantId(null);
                        setVariantForm(emptyVariantForm);
                      }}
                      className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button type="submit" disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">
                    {saving ? 'Saving...' : editingVariantId ? 'Update Variant' : 'Add Variant'}
                  </button>
                </div>
              </div>
            </form>

            <div className="space-y-2">
              {(editingDetail.product_variants || []).map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-3.5 text-sm">
                  <div>
                    <p className="font-bold text-ink">
                      {v.variant_label} <span className="ml-2 text-xs font-normal text-stone-500">SKU: {v.sku}</span>
                    </p>
                    <p className="text-xs text-stone-500">
                      Stock: {v.inventory_balances?.[0]?.quantity_on_hand ?? 0} • Threshold: {v.low_stock_threshold}
                      {v.selling_price_paise !== null ? ` • Override: ${formatINR(v.selling_price_paise)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={v.is_active ? 'active' : 'inactive'} />
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVariantId(v.id);
                        setVariantForm({
                          sku: v.sku,
                          variant_label: v.variant_label,
                          mrp_inr: v.mrp_paise !== null ? paiseToRupeesInput(v.mrp_paise) : '',
                          selling_inr: v.selling_price_paise !== null ? paiseToRupeesInput(v.selling_price_paise) : '',
                          sale_inr: v.sale_price_paise !== null ? paiseToRupeesInput(v.sale_price_paise) : '',
                          low_stock_threshold: v.low_stock_threshold,
                          is_active: v.is_active,
                          attributeValueIds: (v.variant_attribute_values || []).map((x) => x.attribute_value_id)
                        });
                      }}
                      className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold hover:bg-sand-50"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'images' && editingDetail && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-sand-50/60 p-4 space-y-3">
              <FormField id="img-alt" label="Alt Text for Next Upload">
                <input
                  id="img-alt"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  placeholder="e.g. GetIT Runner side profile"
                  className={inputClassName}
                />
              </FormField>
              <MediaUploader
                bucket="product-images"
                folder={`products/${editingDetail.id}`}
                label="Upload Product Image"
                onUploaded={async (res) => {
                  try {
                    const countImgs = (editingDetail.product_images || []).length;
                    await addProductImage({
                      product_id: editingDetail.id,
                      storage_bucket: res.bucket,
                      storage_path: res.path,
                      alt_text: imageAlt.trim() || editingDetail.name,
                      display_order: countImgs,
                      is_primary: countImgs === 0,
                      file_size_bytes: res.size,
                      mime_type: res.mimeType
                    });
                    setImageAlt('');
                    pushToast({ type: 'success', title: 'Image uploaded' });
                    await refreshEditingDetail(editingDetail.id);
                    load();
                  } catch (err) {
                    pushToast({ type: 'error', title: 'Image record failed', message: getReadableErrorMessage(err) });
                  }
                }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(editingDetail.product_images || []).map((img, idx) => (
                <div key={img.id} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
                  <img
                    src={getPublicStorageUrl(img.storage_bucket, img.storage_path)}
                    alt={img.alt_text || editingDetail.name}
                    className="h-16 w-16 shrink-0 rounded-lg border border-line bg-sand-50 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink">{img.alt_text || 'Product image'}</p>
                    <p className="truncate text-[11px] text-stone-500">Order #{img.display_order}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await setPrimaryProductImage(editingDetail.id, img.id);
                          await refreshEditingDetail(editingDetail.id);
                          load();
                        }}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          img.is_primary ? 'bg-gold-soft text-ink' : 'border border-line text-stone-700'
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        {img.is_primary ? 'Primary' : 'Set Primary'}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={async () => {
                          await reorderProductImage(img.id, Math.max(0, img.display_order - 1));
                          await refreshEditingDetail(editingDetail.id);
                        }}
                        aria-label="Move image up"
                        className="rounded-md border border-line p-1 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await reorderProductImage(img.id, img.display_order + 1);
                          await refreshEditingDetail(editingDetail.id);
                        }}
                        aria-label="Move image down"
                        className="rounded-md border border-line p-1"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeProductImage(img);
                          await refreshEditingDetail(editingDetail.id);
                          load();
                        }}
                        aria-label="Delete image"
                        className="rounded-md border border-line p-1 text-danger hover:bg-danger-soft"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDraft}
        title="Delete Draft Product"
        message={`Permanently delete draft "${deleteTarget?.name}"? Published products should be archived instead.`}
        confirmLabel="Delete Draft"
        danger
        loading={saving}
      />
    </div>
  );
}
