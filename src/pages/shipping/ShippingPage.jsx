import { useCallback, useEffect, useState } from 'react';
import { Truck, Save, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { getShippingSettings, saveShippingSettings } from '../../services/operationsService.js';
import { paiseToRupeesInput, rupeesToPaise } from '../../lib/money.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

export function ShippingPage() {
  const { pushToast } = useToast();
  const [configId, setConfigId] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getShippingSettings();
      setConfigId(data.id);
      setForm({
        courier_selection_status: data.courier_selection_status || 'undecided',
        regions_text: Array.isArray(data.serviceable_regions) ? data.serviceable_regions.join(', ') : '',
        standard_shipping_inr: data.standard_shipping_paise !== null ? paiseToRupeesInput(data.standard_shipping_paise) : '',
        free_shipping_threshold_inr:
          data.free_shipping_threshold_paise !== null ? paiseToRupeesInput(data.free_shipping_threshold_paise) : '',
        cod_enabled: Boolean(data.cod_enabled),
        cod_fee_inr: data.cod_fee_paise !== null ? paiseToRupeesInput(data.cod_fee_paise) : '',
        cod_notes: data.cod_notes || '',
        delivery_notes: data.delivery_notes || '',
        return_policy_summary: data.return_policy_summary || '',
        is_configured: Boolean(data.is_configured)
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
    let standardPaise = null,
      thresholdPaise = null,
      codFeePaise = null;
    try {
      if (form.standard_shipping_inr.trim()) standardPaise = rupeesToPaise(form.standard_shipping_inr);
      if (form.free_shipping_threshold_inr.trim()) thresholdPaise = rupeesToPaise(form.free_shipping_threshold_inr);
      if (form.cod_fee_inr.trim()) codFeePaise = rupeesToPaise(form.cod_fee_inr);
    } catch (err) {
      pushToast({ type: 'error', title: 'Validation', message: err.message });
      return;
    }

    const regions = form.regions_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await saveShippingSettings(configId, {
        courier_selection_status: form.courier_selection_status,
        serviceable_regions: regions,
        standard_shipping_paise: standardPaise,
        free_shipping_threshold_paise: thresholdPaise,
        cod_enabled: form.cod_enabled,
        cod_fee_paise: codFeePaise,
        cod_notes: form.cod_notes.trim() || null,
        delivery_notes: form.delivery_notes.trim() || null,
        return_policy_summary: form.return_policy_summary.trim() || null,
        is_configured: form.is_configured
      });
      pushToast({ type: 'success', title: 'Shipping configuration saved' });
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
        title="Shipping Configuration"
        description="Configuration-only Pan-India shipping rules and COD flags. Live courier APIs, PIN-code checks, and label generation are out of Phase 1 scope."
      />

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-sand-200 bg-sand-100/70 p-4 text-xs text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
        <div>
          Courier partner integration remains undecided in <code>PROJECT_OVERVIEW.md</code>. Store
          only owner-approved rates, regions, and policy notes here—do not enter API secrets or
          unverified delivery timelines.
        </div>
      </div>

      {form && (
        <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-line bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-ink">
            <Truck className="h-4 w-4" />
            Delivery & COD Rules
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="sh-courier" label="Courier Selection Status">
              <select
                id="sh-courier"
                value={form.courier_selection_status}
                onChange={(e) => setForm((f) => ({ ...f, courier_selection_status: e.target.value }))}
                className={inputClassName}
              >
                <option value="undecided">Undecided</option>
                <option value="evaluating">Evaluating Partners</option>
                <option value="approved_pending_api">Approved (Pending Integration)</option>
              </select>
            </FormField>
            <FormField id="sh-std" label="Standard Shipping Fee (INR)">
              <input
                id="sh-std"
                value={form.standard_shipping_inr}
                onChange={(e) => setForm((f) => ({ ...f, standard_shipping_inr: e.target.value }))}
                placeholder="Unset"
                className={inputClassName}
              />
            </FormField>
            <FormField id="sh-free" label="Free Shipping Threshold (INR)">
              <input
                id="sh-free"
                value={form.free_shipping_threshold_inr}
                onChange={(e) => setForm((f) => ({ ...f, free_shipping_threshold_inr: e.target.value }))}
                placeholder="Unset"
                className={inputClassName}
              />
            </FormField>
          </div>

          <FormField id="sh-regions" label="Approved Serviceable Regions (Comma-separated)" hint="Leave empty until launch coverage is approved">
            <input
              id="sh-regions"
              value={form.regions_text}
              onChange={(e) => setForm((f) => ({ ...f, regions_text: e.target.value }))}
              placeholder="e.g. Maharashtra, Karnataka, Delhi NCR"
              className={inputClassName}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-line bg-paper p-4">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-ink">
                <input
                  type="checkbox"
                  checked={form.cod_enabled}
                  onChange={(e) => setForm((f) => ({ ...f, cod_enabled: e.target.checked }))}
                />
                Enable Cash on Delivery (COD) Flag
              </label>
              <FormField id="sh-cod-fee" label="COD Handling Fee (INR)">
                <input
                  id="sh-cod-fee"
                  value={form.cod_fee_inr}
                  onChange={(e) => setForm((f) => ({ ...f, cod_fee_inr: e.target.value }))}
                  placeholder="Optional"
                  className={inputClassName}
                />
              </FormField>
            </div>
            <FormField id="sh-cod-notes" label="COD Eligibility & Reconciliation Notes">
              <textarea
                id="sh-cod-notes"
                rows={4}
                value={form.cod_notes}
                onChange={(e) => setForm((f) => ({ ...f, cod_notes: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="sh-del-notes" label="Delivery Policy Notes">
              <textarea id="sh-del-notes" rows={3} value={form.delivery_notes} onChange={(e) => setForm((f) => ({ ...f, delivery_notes: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="sh-ret-notes" label="Return Pickup Notes">
              <textarea id="sh-ret-notes" rows={3} value={form.return_policy_summary} onChange={(e) => setForm((f) => ({ ...f, return_policy_summary: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
              <input
                type="checkbox"
                checked={form.is_configured}
                onChange={(e) => setForm((f) => ({ ...f, is_configured: e.target.checked }))}
              />
              Mark shipping rules as owner-approved
            </label>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white hover:bg-ink-soft">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Shipping Config'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
