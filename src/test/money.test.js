import { describe, expect, it } from 'vitest';
import { calcDiscountPercent, formatINR, paiseToRupeesInput, rupeesToPaise } from '../lib/money.js';
import { GSTIN_REGEX, slugify, validateImageFile } from '../lib/formatters.js';
import { getReadableErrorMessage, isDatabaseSetupMissingError } from '../lib/errors.js';

describe('money utilities (INR paise)', () => {
  it('converts INR strings to exact integer paise without floating-point drift', () => {
    expect(rupeesToPaise('19.99')).toBe(1999);
    expect(rupeesToPaise('4999')).toBe(499900);
    expect(rupeesToPaise('0.5')).toBe(50);
    expect(rupeesToPaise('')).toBeNull();
  });

  it('rejects negative or >2 decimal values', () => {
    expect(() => rupeesToPaise('-10')).toThrow();
    expect(() => rupeesToPaise('12.345')).toThrow();
  });

  it('formats paise into INR and editable inputs', () => {
    expect(paiseToRupeesInput(449900)).toBe('4499.00');
    expect(formatINR(125000)).toContain('1,250.00');
    expect(calcDiscountPercent(500000, 400000)).toBe(20);
  });
});

describe('formatters & validation', () => {
  it('validates Indian GSTIN format', () => {
    expect(GSTIN_REGEX.test('27ABCDE1234F1Z5')).toBe(true);
    expect(GSTIN_REGEX.test('INVALID')).toBe(false);
  });

  it('slugifies product and category names', () => {
    expect(slugify('GetIT Sports Shoes (Pro)')).toBe('getit-sports-shoes-pro');
  });

  it('validates image MIME type and 5 MB limit', () => {
    expect(validateImageFile({ type: 'image/webp', size: 1024 })).toBeNull();
    expect(validateImageFile({ type: 'application/pdf', size: 1024 })).toMatch(/Unsupported/i);
    expect(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 })).toMatch(/5 MB/i);
  });
});

describe('error mapping', () => {
  it('detects missing database setup errors', () => {
    expect(isDatabaseSetupMissingError({ code: '42P01' })).toBe(true);
    expect(getReadableErrorMessage({ code: 'PGRST205' })).toMatch(/database_setup\.sql/);
  });
});
