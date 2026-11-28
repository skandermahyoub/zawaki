import { CurrencyCode, Lang } from '../types';

export const DEFAULT_EXCHANGE_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  YER: 535,
  IDR: 15850,
};

export function formatMoney(
  amountUSD: number,
  currency: CurrencyCode,
  exchangeRates: Record<CurrencyCode, number> = DEFAULT_EXCHANGE_RATES,
  lang: Lang = 'en'
): string {
  const rate = exchangeRates[currency] || 1;
  const converted = amountUSD * rate;
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'id' ? 'id-ID' : 'en-US';

  if (currency === 'USD') {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(converted);
  }
  if (currency === 'IDR') {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Math.round(converted));
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(converted))} YER`;
}

export function formatDateLocalized(iso: string, lang: Lang): string {
  if (!iso) return '';
  const locale = lang === 'ar' ? 'ar-YE' : lang === 'id' ? 'id-ID' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
