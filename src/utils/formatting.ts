import { CurrencyCode, Lang } from '../types';

export interface CurrencyMeta {
  code: CurrencyCode;
  decimals: number;
  symbolAr: string;
  symbolEn: string;
  nameAr: string;
  nameEn: string;
  nameId: string;
}

export const PRIMARY_CURRENCIES: CurrencyMeta[] = [
  {
    code: 'YER',
    decimals: 0,
    symbolAr: 'ر.ي (قديم)',
    symbolEn: 'YER (Old)',
    nameAr: 'الريال اليمني القديم',
    nameEn: 'Old Yemeni Rial',
    nameId: 'Rial Yaman Lama',
  },
  {
    code: 'USD',
    decimals: 2,
    symbolAr: '$',
    symbolEn: '$',
    nameAr: 'الدولار الأمريكي',
    nameEn: 'US Dollar',
    nameId: 'Dolar AS',
  },
  {
    code: 'SAR',
    decimals: 2,
    symbolAr: 'ر.س',
    symbolEn: 'SAR',
    nameAr: 'الريال السعودي',
    nameEn: 'Saudi Riyal',
    nameId: 'Riyal Saudi',
  },
  {
    code: 'AED',
    decimals: 2,
    symbolAr: 'د.إ',
    symbolEn: 'AED',
    nameAr: 'الدرهم الإماراتي',
    nameEn: 'UAE Dirham',
    nameId: 'Dirham UEA',
  },
  {
    code: 'OMR',
    decimals: 3,
    symbolAr: 'ر.ع',
    symbolEn: 'OMR',
    nameAr: 'الريال العماني',
    nameEn: 'Omani Rial',
    nameId: 'Rial Oman',
  },
  {
    code: 'BHD',
    decimals: 3,
    symbolAr: 'د.ب',
    symbolEn: 'BHD',
    nameAr: 'الدينار البحريني',
    nameEn: 'Bahraini Dinar',
    nameId: 'Dinar Bahrain',
  },
  {
    code: 'QAR',
    decimals: 2,
    symbolAr: 'ر.ق',
    symbolEn: 'QAR',
    nameAr: 'الريال القطري',
    nameEn: 'Qatari Riyal',
    nameId: 'Riyal Qatar',
  },
  {
    code: 'KWD',
    decimals: 3,
    symbolAr: 'د.ك',
    symbolEn: 'KWD',
    nameAr: 'الدينار الكويتي',
    nameEn: 'Kuwaiti Dinar',
    nameId: 'Dinar Kuwait',
  },
];

export const DEFAULT_EXCHANGE_RATES: Record<CurrencyCode, number> = {
  YER: 535,
  USD: 1,
  SAR: 3.75,
  AED: 3.6725,
  OMR: 0.3845,
  BHD: 0.376,
  QAR: 3.64,
  KWD: 0.307,
  IDR: 15850,
};

export function formatMoney(
  amountUSD: number,
  currency: CurrencyCode,
  exchangeRates: Partial<Record<CurrencyCode, number>> = DEFAULT_EXCHANGE_RATES,
  lang: Lang = 'en'
): string {
  const rate = exchangeRates[currency] || DEFAULT_EXCHANGE_RATES[currency] || 1;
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

  const meta = PRIMARY_CURRENCIES.find((c) => c.code === currency);
  const decimals = meta?.decimals ?? 2;
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'en-US' : locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(decimals === 0 ? Math.round(converted) : converted);

  if (currency === 'YER') {
    return lang === 'ar' ? `${formatted} ر.ي (قديم)` : `${formatted} YER`;
  }
  const symbol = lang === 'ar' ? meta?.symbolAr || currency : currency;
  return `${formatted} ${symbol}`;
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

export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  const digits = (rawPhone || '+967770000108').replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function compressReceiptImage(file: File, maxDimension = 720, quality = 0.62): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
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
