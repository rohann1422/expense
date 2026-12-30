import { CURRENCIES } from './constants.js';

export function formatMoney(amount, currencyCode = 'INR') {
  const num = Number(amount || 0);
  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: Math.abs(num % 1) > 0.001 ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency.symbol}${num.toFixed(2)}`;
  }
}

export function formatCompactMoney(amount, currencyCode = 'INR') {
  const num = Number(amount || 0);
  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  if (currency.code === 'INR') {
    if (Math.abs(num) >= 10000000) return `${currency.symbol}${(num / 10000000).toFixed(1)}Cr`;
    if (Math.abs(num) >= 100000) return `${currency.symbol}${(num / 100000).toFixed(1)}L`;
    if (Math.abs(num) >= 1000) return `${currency.symbol}${(num / 1000).toFixed(1)}k`;
  }
  if (Math.abs(num) >= 1000000) return `${currency.symbol}${(num / 1000000).toFixed(1)}M`;
  if (Math.abs(num) >= 1000) return `${currency.symbol}${(num / 1000).toFixed(1)}k`;
  return `${currency.symbol}${num}`;
}

export function formatDate(dateVal, formatStyle = 'DD MMM YYYY') {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  if (formatStyle === 'YYYY-MM-DD') {
    return d.toISOString().slice(0, 10);
  }
  if (formatStyle === 'DD/MM/YYYY') {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  }
  if (formatStyle === 'MM/DD/YYYY') {
    return new Intl.DateTimeFormat('en-US', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function toInputDate(dateVal = new Date()) {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function getCurrencySymbol(code = 'INR') {
  return (CURRENCIES.find((c) => c.code === code) || CURRENCIES[0]).symbol;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
