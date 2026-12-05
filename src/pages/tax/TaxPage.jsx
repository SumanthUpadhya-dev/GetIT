import { useCallback, useEffect, useState } from 'react';
import { ReceiptIndianRupee, Plus, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { getStoreSettings, listTaxCodes, saveTaxCode, saveTaxRate } from '../../services/taxService.js';
import { formatDate } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function TaxPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission('tax.manage');

  const [taxCodes, setTaxCodes] = useState([]);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [codeModal, setCodeModal] = useState(false);
  const [codeForm, setCodeForm] = useState({ hsn_code: '', description: '', supply_type: 'goods', notes: '' });

  const [rateModal, setRateModal] = useState(false);
  const [targetCode, setTargetCode] = useState(null);
  const [rateForm, setRateForm] = useState({
    rate_name: '',
    cgst_rate: '0',
    sgst_rate: '0',
    igst_rate: '0',
    effective_from: new Date().toISOString().slice(0, 10),
    effective_to: '',
    notes: ''
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [codes, settings] = await Promise.all([listTaxCodes(), getStoreSettings()]);
      setTaxCodes(codes);
      setStore(settings);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveCode = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveTaxCode({
        hsn_code: codeForm.hsn_code.trim(),
        description: codeForm.description.trim(),
        supply_type: codeForm.supply_type,
        notes: codeForm.notes.trim() || null,
        is_active: true
      });
      pushToast({ type: 'success', title: 'HSN code saved' });
      setCodeModal(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRate = async (e) => {
    e.preventDefault();
    if (!targetCode) return;
    const cgst = Number(rateForm.cgst_rate);
    const sgst = Number(rateForm.sgst_rate);
    const igst = Number(rateForm.igst_rate);
    if (Number.isNaN(cgst) || Number.isNaN(sgst) || Number.isNaN(igst) || cgst < 0 || sgst < 0 || igst < 0) {
      pushToast({ type: 'error', title: 'Validation', message: 'Rates must be non-negative numbers.' });
      return;
    }
    if (Math.abs(igst - (cgst + sgst)) > 0.001) {
      pushToast({
        type: 'error',
        title: 'GST Split Rule',
        message: 'IGST must equal CGST + SGST (CGST+SGST applies intra-state; IGST applies inter-state).'
      });
      return;
    }

    setSaving(true);
    try {
      await saveTaxRate({
        tax_code_id: targetCode.id,
        rate_name: rateForm.rate_name.trim(),
        cgst_rate: cgst,
        sgst_rate: sgst,
        igst_rate: igst,
        effective_from: rateForm.effective_from,
        effective_to: rateForm.effective_to || null,
        notes: rateForm.notes.trim() || null,
        is_active: true
      });
      pushToast({ type: 'success', title: 'GST rate added' });
      setRateModal(false);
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
        title="GST & Tax Configuration"
        description="Configure owner-approved HSN codes and effective-dated CGST, SGST, and IGST rates. No rates are invented or pre-seeded."
        actions={
          canManage && (
            <button
              type="button"
              onClick={() => {
                setCodeForm({ hsn_code: '', description: '', supply_type: 'goods', notes: '' });
                setCodeModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
            >
              <Plus className="h-4 w-4" />
              Add HSN Code
            </button>
          )
        }
      />

      <div className="mb-6 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-xs text-ink">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div>
            <p className="font-bold">Tax Compliance & Invoice Notice (Phase 1)</p>
            <p className="mt-1 leading-relaxed text-ink-soft">
              Current GST Registration Status:{' '}
              <strong className="uppercase">{store?.gst_registration_status || 'unconfigured'}</strong>
              {store?.gstin ? ` • GSTIN: ${store.gstin}` : ' • No GSTIN supplied yet'}. Validate all
              HSN slabs, intra/inter-state rules, and seller-of-record invoice issuer arrangements
              with a qualified Indian tax professional before enabling live GST invoicing.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
      ) : taxCodes.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No HSN / GST Rates Configured"
          description="Per compliance rules, zero GST rates are pre-seeded. Add approved HSN codes and CGST/SGST/IGST rates once confirmed."
        />
      ) : (
        <div className="space-y-4">
          {taxCodes.map((tc) => (
            <div key={tc.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-ink">HSN {tc.hsn_code}</h2>
                    <StatusBadge status={tc.is_active ? 'active' : 'inactive'} />
                  </div>
                  <p className="mt-0.5 text-sm text-stone-700">{tc.description}</p>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setTargetCode(tc);
                      setRateForm({
                        rate_name: '',
                        cgst_rate: '0',
                        sgst_rate: '0',
                        igst_rate: '0',
                        effective_from: new Date().toISOString().slice(0, 10),
                        effective_to: '',
                        notes: ''
                      });
                      setRateModal(true);
                    }}
                    className="rounded-xl bg-sand-100 px-3.5 py-2 text-xs font-bold text-ink hover:bg-sand-200"
                  >
                    + Add Effective Rate
                  </button>
                )}
              </div>

              <div className="mt-4 overflow-x-auto">
                {tc.tax_rates.length === 0 ? (
                  <p className="text-xs text-stone-500">No effective-dated rates attached yet.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-line text-stone-500">
                      <tr>
                        <th className="py-2 pr-4">Schedule Name</th>
                        <th className="py-2 pr-4">Intra-state (CGST + SGST)</th>
                        <th className="py-2 pr-4">Inter-state (IGST)</th>
                        <th className="py-2 pr-4">Effective Dates</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {tc.tax_rates.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-4 font-bold text-ink">{r.rate_name}</td>
                          <td className="py-2.5 pr-4">
                            {r.cgst_rate}% + {r.sgst_rate}%
                          </td>
                          <td className="py-2.5 pr-4 font-bold">{r.igst_rate}%</td>
                          <td className="py-2.5 pr-4 text-stone-500">
                            {formatDate(r.effective_from)} → {r.effective_to ? formatDate(r.effective_to) : 'Ongoing'}
                          </td>
                          <td className="py-2.5">
                            <StatusBadge status={r.is_active ? 'active' : 'inactive'} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={codeModal} onClose={() => setCodeModal(false)} title="Add HSN Code" maxWidth="max-w-md">
        <form onSubmit={handleSaveCode} className="space-y-4">
          <FormField id="hsn-code" label="HSN / SAC Code" required>
            <input id="hsn-code" required value={codeForm.hsn_code} onChange={(e) => setCodeForm((f) => ({ ...f, hsn_code: e.target.value }))} placeholder="e.g. 6404" className={inputClassName} />
          </FormField>
          <FormField id="hsn-desc" label="Official Description" required>
            <input id="hsn-desc" required value={codeForm.description} onChange={(e) => setCodeForm((f) => ({ ...f, description: e.target.value }))} className={inputClassName} />
          </FormField>
          <FormField id="hsn-type" label="Supply Type">
            <select id="hsn-type" value={codeForm.supply_type} onChange={(e) => setCodeForm((f) => ({ ...f, supply_type: e.target.value }))} className={inputClassName}>
              <option value="goods">Goods</option>
              <option value="services">Services</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCodeModal(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">Save HSN</button>
          </div>
        </form>
      </Modal>

      <Modal open={rateModal} onClose={() => setRateModal(false)} title={`Add GST Rate — HSN ${targetCode?.hsn_code || ''}`} maxWidth="max-w-lg">
        <form onSubmit={handleSaveRate} className="space-y-4">
          <FormField id="rate-name" label="Schedule Label" required>
            <input id="rate-name" required value={rateForm.rate_name} onChange={(e) => setRateForm((f) => ({ ...f, rate_name: e.target.value }))} placeholder="Approved footwear slab" className={inputClassName} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField id="rate-cgst" label="CGST (%)" required>
              <input
                id="rate-cgst"
                type="number"
                step="0.01"
                min="0"
                max="50"
                required
                value={rateForm.cgst_rate}
                onChange={(e) => {
                  const val = e.target.value;
                  const igst = (Number(val || 0) + Number(rateForm.sgst_rate || 0)).toFixed(2);
                  setRateForm((f) => ({ ...f, cgst_rate: val, igst_rate: igst }));
                }}
                className={inputClassName}
              />
            </FormField>
            <FormField id="rate-sgst" label="SGST (%)" required>
              <input
                id="rate-sgst"
                type="number"
                step="0.01"
                min="0"
                max="50"
                required
                value={rateForm.sgst_rate}
                onChange={(e) => {
                  const val = e.target.value;
                  const igst = (Number(rateForm.cgst_rate || 0) + Number(val || 0)).toFixed(2);
                  setRateForm((f) => ({ ...f, sgst_rate: val, igst_rate: igst }));
                }}
                className={inputClassName}
              />
            </FormField>
            <FormField id="rate-igst" label="IGST (%)" required hint="Must equal CGST + SGST">
              <input id="rate-igst" type="number" step="0.01" min="0" max="100" required value={rateForm.igst_rate} onChange={(e) => setRateForm((f) => ({ ...f, igst_rate: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id="rate-from" label="Effective From" required>
              <input id="rate-from" type="date" required value={rateForm.effective_from} onChange={(e) => setRateForm((f) => ({ ...f, effective_from: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="rate-to" label="Effective To (Optional)">
              <input id="rate-to" type="date" value={rateForm.effective_to} onChange={(e) => setRateForm((f) => ({ ...f, effective_to: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setRateModal(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">Save Rate</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
