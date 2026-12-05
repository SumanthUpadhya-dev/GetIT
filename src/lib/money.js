const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function formatINR(paise) {
  if (paise === null || paise === undefined || Number.isNaN(Number(paise))) {
    return '—';
  }
  return inrFormatter.format(Number(paise) / 100);
}

export function paiseToRupeesInput(paise) {
  if (paise === null || paise === undefined || paise === '') return '';
  return (Number(paise) / 100).toFixed(2);
}

/**
 * Deterministically converts an INR string/number (up to 2 decimals) into integer paise.
 * Avoids floating-point multiplication drift by parsing string digits directly.
 */
export function rupeesToPaise(input) {
  if (input === null || input === undefined) return null;
  const cleaned = String(input).trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error('Enter a valid non-negative INR amount with up to 2 decimal places.');
  }
  const [whole, frac = ''] = cleaned.split('.');
  const paiseStr = (frac + '00').slice(0, 2);
  return Number(whole) * 100 + Number(paiseStr);
}

export function calcDiscountPercent(mrpPaise, sellingPaise) {
  if (!mrpPaise || mrpPaise <= 0 || sellingPaise === null || sellingPaise === undefined) {
    return 0;
  }
  if (sellingPaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - sellingPaise) / mrpPaise) * 100);
}
