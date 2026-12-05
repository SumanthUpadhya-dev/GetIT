import { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, Plus, Pencil } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { listAttributes, saveAttribute, saveAttributeValue } from '../../services/catalogService.js';
import { slugify } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

export function AttributesPage() {
  const { pushToast } = useToast();
  const [attributes, setAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [attrModal, setAttrModal] = useState(false);
  const [editingAttr, setEditingAttr] = useState(null);
  const [attrForm, setAttrForm] = useState({
    name: '',
    code: '',
    input_type: 'select',
    applies_to: 'all',
    display_order: 0,
    is_active: true
  });

  const [valModal, setValModal] = useState(false);
  const [targetAttr, setTargetAttr] = useState(null);
  const [valForm, setValForm] = useState({ value: '', label: '', swatch_hex: '', display_order: 0 });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAttributes(await listAttributes());
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveAttr = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAttribute(
        {
          name: attrForm.name.trim(),
          code: attrForm.code.trim() || slugify(attrForm.name).replace(/-/g, '_'),
          input_type: attrForm.input_type,
          applies_to: attrForm.applies_to,
          display_order: Number(attrForm.display_order || 0),
          is_active: attrForm.is_active
        },
        editingAttr?.id || null
      );
      pushToast({ type: 'success', title: 'Attribute saved' });
      setAttrModal(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVal = async (e) => {
    e.preventDefault();
    if (!targetAttr) return;
    setSaving(true);
    try {
      await saveAttributeValue({
        attribute_id: targetAttr.id,
        value: valForm.value.trim(),
        label: (valForm.label.trim() || valForm.value.trim()),
        swatch_hex: valForm.swatch_hex.trim() || null,
        display_order: Number(valForm.display_order || 0),
        is_active: true
      });
      pushToast({ type: 'success', title: 'Option added', message: `${targetAttr.name}: ${valForm.label || valForm.value}` });
      setValModal(false);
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
        title="Attributes & Size Systems"
        description="Configure separate footwear sizes (e.g. UK/EU), clothing sizes (S–XXL / waist), colours, and fit options."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingAttr(null);
              setAttrForm({
                name: '',
                code: '',
                input_type: 'select',
                applies_to: 'all',
                display_order: attributes.length,
                is_active: true
              });
              setAttrModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
          >
            <Plus className="h-4 w-4" />
            Add Attribute
          </button>
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : attributes.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No Product Attributes Defined"
          description="Create attributes such as Footwear Size (UK), Apparel Size, Colour, or Fit before creating product variants."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {attributes.map((attr) => (
            <div key={attr.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-ink">{attr.name}</h2>
                    <StatusBadge status={attr.is_active ? 'active' : 'inactive'} />
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Code: <code>{attr.code}</code> • Applies to: <strong>{attr.applies_to}</strong> •
                    Type: {attr.input_type}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAttr(attr);
                      setAttrForm({
                        name: attr.name,
                        code: attr.code,
                        input_type: attr.input_type,
                        applies_to: attr.applies_to,
                        display_order: attr.display_order,
                        is_active: attr.is_active
                      });
                      setAttrModal(true);
                    }}
                    className="rounded-lg border border-line p-1.5 text-stone-700 hover:bg-sand-50"
                    aria-label={`Edit ${attr.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetAttr(attr);
                      setValForm({
                        value: '',
                        label: '',
                        swatch_hex: '',
                        display_order: attr.attribute_values.length
                      });
                      setValModal(true);
                    }}
                    className="rounded-lg bg-sand-100 px-3 py-1.5 text-xs font-bold text-ink hover:bg-sand-200"
                  >
                    + Add Value
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {attr.attribute_values.length === 0 ? (
                  <span className="text-xs text-stone-500">No option values added yet.</span>
                ) : (
                  attr.attribute_values.map((val) => (
                    <span
                      key={val.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold text-ink"
                    >
                      {val.swatch_hex && (
                        <span
                          className="h-3 w-3 rounded-full border border-ink/20"
                          style={{ backgroundColor: val.swatch_hex }}
                          aria-hidden="true"
                        />
                      )}
                      {val.label}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={attrModal}
        onClose={() => setAttrModal(false)}
        title={editingAttr ? 'Edit Attribute' : 'Create Attribute'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveAttr} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="attr-name" label="Name" required>
              <input
                id="attr-name"
                required
                value={attrForm.name}
                onChange={(e) =>
                  setAttrForm((f) => ({
                    ...f,
                    name: e.target.value,
                    code: editingAttr ? f.code : slugify(e.target.value).replace(/-/g, '_')
                  }))
                }
                placeholder="e.g. Footwear Size (UK)"
                className={inputClassName}
              />
            </FormField>
            <FormField id="attr-code" label="Code" required>
              <input
                id="attr-code"
                required
                value={attrForm.code}
                onChange={(e) => setAttrForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="footwear_size_uk"
                className={inputClassName}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="attr-type" label="Input Type">
              <select
                id="attr-type"
                value={attrForm.input_type}
                onChange={(e) => setAttrForm((f) => ({ ...f, input_type: e.target.value }))}
                className={inputClassName}
              >
                <option value="select">Select / Size Chip</option>
                <option value="color">Colour Swatch</option>
                <option value="text">Text Option</option>
              </select>
            </FormField>
            <FormField id="attr-applies" label="Applies To">
              <select
                id="attr-applies"
                value={attrForm.applies_to}
                onChange={(e) => setAttrForm((f) => ({ ...f, applies_to: e.target.value }))}
                className={inputClassName}
              >
                <option value="all">All Products</option>
                <option value="footwear">Footwear</option>
                <option value="clothing">Clothing</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAttrModal(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">
              {saving ? 'Saving...' : 'Save Attribute'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={valModal}
        onClose={() => setValModal(false)}
        title={`Add Value to ${targetAttr?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveVal} className="space-y-4">
          <FormField id="val-label" label="Display Label" required>
            <input
              id="val-label"
              required
              value={valForm.label}
              onChange={(e) =>
                setValForm((f) => ({ ...f, label: e.target.value, value: slugify(e.target.value) || e.target.value }))
              }
              placeholder="e.g. UK 9, XL, Charcoal Black"
              className={inputClassName}
            />
          </FormField>
          <FormField id="val-code" label="Normalized Value" required>
            <input
              id="val-code"
              required
              value={valForm.value}
              onChange={(e) => setValForm((f) => ({ ...f, value: e.target.value }))}
              className={inputClassName}
            />
          </FormField>
          {targetAttr?.input_type === 'color' && (
            <FormField id="val-hex" label="Swatch Hex (#RRGGBB)">
              <input
                id="val-hex"
                value={valForm.swatch_hex}
                onChange={(e) => setValForm((f) => ({ ...f, swatch_hex: e.target.value }))}
                placeholder="#171613"
                className={inputClassName}
              />
            </FormField>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setValModal(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">
              {saving ? 'Adding...' : 'Add Value'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
