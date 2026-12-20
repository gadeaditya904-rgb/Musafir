/**
 * Formatting and serialization helpers matching backend/app/database/models.py
 */

const CURRENCY_LOCALES = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  CHF: 'de-CH',
  JPY: 'ja-JP',
  GBP: 'en-GB',
  CAD: 'en-CA',
  NOK: 'nb-NO',
};

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatMoney(amount, currency = 'INR') {
  const num = Number(amount ?? 0);
  const safeNum = Number.isFinite(num) ? num : 0;
  const code = (currency || 'INR').toUpperCase();
  const locale = CURRENCY_LOCALES[code] || 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: safeNum % 1 === 0 ? 0 : 2,
    }).format(safeNum);
  } catch {
    return `${code} ${safeNum.toLocaleString()}`;
  }
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatMonthRange(bestSeason) {
  if (!bestSeason) return 'Winter';
  const start = MONTH_SHORT[(bestSeason.start_month || 1) - 1] || 'Dec';
  const end = MONTH_SHORT[(bestSeason.end_month || 2) - 1] || 'Feb';
  return `${start} – ${end}`;
}

export function formatMonthList(openMonths = []) {
  if (!Array.isArray(openMonths) || openMonths.length === 0) return 'Year-round';
  return openMonths.map((m) => MONTH_SHORT[m - 1] || m).join(', ');
}

export function formatTempRange(tempRange) {
  if (!tempRange) return '—';
  return `${tempRange.min_c}°C to ${tempRange.max_c}°C`;
}

export function daysBetween(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  const s = new Date(`${startDate}T00:00:00Z`);
  const e = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1);
}

/**
 * Omit null, undefined, and empty strings recursively (mirrors models.omit_absent).
 */
export function omitAbsent(obj) {
  if (Array.isArray(obj)) return obj;
  if (!obj || typeof obj !== 'object') return obj;
  const cleaned = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v === null || v === undefined) return;
    if (typeof v === 'string' && v === '') return;
    if (typeof v === 'object' && !Array.isArray(v)) {
      cleaned[k] = omitAbsent(v);
    } else {
      cleaned[k] = v;
    }
  });
  return cleaned;
}

export function toMoneyNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}
