const VARIANT_CLASSES = {
  active: 'bg-success-soft text-success border-success/20',
  approved: 'bg-success-soft text-success border-success/20',
  paid: 'bg-success-soft text-success border-success/20',
  delivered: 'bg-success-soft text-success border-success/20',
  registered: 'bg-success-soft text-success border-success/20',
  draft: 'bg-sand-100 text-ink-soft border-sand-200',
  pending: 'bg-warning-soft text-warning border-warning/20',
  pending_approval: 'bg-warning-soft text-warning border-warning/20',
  low_stock: 'bg-warning-soft text-warning border-warning/20',
  paused: 'bg-warning-soft text-warning border-warning/20',
  unconfigured: 'bg-warning-soft text-warning border-warning/20',
  inactive: 'bg-sand-100 text-stone-700 border-line',
  archived: 'bg-sand-100 text-stone-500 border-line',
  cancelled: 'bg-danger-soft text-danger border-danger/20',
  rejected: 'bg-danger-soft text-danger border-danger/20',
  failed: 'bg-danger-soft text-danger border-danger/20',
  out_of_stock: 'bg-danger-soft text-danger border-danger/20',
  suspended: 'bg-danger-soft text-danger border-danger/20'
};

export function StatusBadge({ status, label }) {
  const key = String(status || 'unknown').toLowerCase();
  const style = VARIANT_CLASSES[key] || 'bg-sand-100 text-ink-soft border-line';
  const display = label || String(status || 'Unknown').replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${style}`}
    >
      {display}
    </span>
  );
}
