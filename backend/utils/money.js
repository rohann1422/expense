import { CURRENCIES } from '../config/constants.js';

/**
 * Convert a major-unit monetary value (e.g., rupees 123.45) to integer minor units (paise 12345).
 * Throws if invalid or negative when allowNegative is false.
 */
export function toPaise(amountMajor, { allowNegative = false } = {}) {
  const num = Number(amountMajor);
  if (!Number.isFinite(num)) {
    throw new Error('Invalid monetary amount');
  }
  const paise = Math.round(num * 100);
  if (!allowNegative && paise < 0) {
    throw new Error('Monetary amount cannot be negative');
  }
  return paise;
}

/**
 * Convert integer paise back to major unit number (for display / serialization).
 */
export function fromPaise(paise) {
  const val = Number(paise || 0);
  return Math.round(val) / 100;
}

/**
 * Safely sum an array of integer paise values.
 */
export function sumPaise(values) {
  return values.reduce((acc, v) => acc + Math.round(Number(v || 0)), 0);
}

/**
 * Calculate percentage rounded to 2 decimals without NaN/Infinity.
 */
export function safePercent(numerator, denominator) {
  const den = Number(denominator || 0);
  const num = Number(numerator || 0);
  if (!Number.isFinite(den) || den <= 0 || !Number.isFinite(num)) {
    return 0;
  }
  return Math.round((num / den) * 10000) / 100;
}

/**
 * Format integer paise as currency string (defaults to INR en-IN formatting).
 */
export function formatCurrency(paise, currencyCode = 'INR') {
  const currency =
    CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const value = fromPaise(paise);
  return new Intl.NumberFormat(currency.locale, {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPaiseObject(paise, currencyCode = 'INR') {
  return {
    paise: Math.round(Number(paise || 0)),
    amount: fromPaise(paise),
    formatted: formatCurrency(paise, currencyCode),
  };
}
