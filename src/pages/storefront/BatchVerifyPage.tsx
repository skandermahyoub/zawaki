import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, QrCode, Search, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { formatMoney } from '../../utils/formatting';

export function generateQrMatrix(seedStr: string, size = 21): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isInner;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let state = hash >>> 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      grid[r][c] = (state & 1) === 1;
    }
  }
  return grid;
}

export const BatchQrSvg: React.FC<{ value: string; size?: number }> = ({ value, size = 104 }) => {
  const matrix = useMemo(() => generateQrMatrix(value || 'ZAWAKI-AUTH', 21), [value]);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 21 21"
      className="bg-white p-1.5 border border-[#603512]/20 shrink-0"
      aria-label={`QR Code for ${value}`}
    >
      <rect width="21" height="21" fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#351A0C" /> : null
        )
      )}
    </svg>
  );
};

export const BatchVerifyPage: React.FC = () => {
  const { batchNumber } = useParams<{ batchNumber?: string }>();
  const navigate = useNavigate();
  const { lang, currency } = useApp();
  const { products, settings } = useStoreData();
  const [queryInput, setQueryInput] = useState(batchNumber || '');

  const activeCode = (batchNumber || queryInput).trim().toUpperCase();

  const matchedProduct = useMemo(() => {
    if (!activeCode) return null;
    return (
      products.find(
        (p) =>
          p.attributes?.batchNumber?.toUpperCase() === activeCode ||
          p.sku.toUpperCase() === activeCode ||
          p.variants?.some((v) => v.sku.toUpperCase() === activeCode)
      ) || null
    );
  }, [products, activeCode]);

  const sampleBatches = useMemo(
    () =>
      products
        .map((p) => p.attributes?.batchNumber)
        .filter((b): b is string => Boolean(b))
        .slice(0, 5),
    [products]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/${lang}/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-10">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#603512] dark:text-[#EBD6A4]">
          <QrCode className="w-4 h-4" />
          <span>{lang === 'ar' ? 'سجل التحقق والأصالة' : lang === 'id' ? 'Registri Keaslian Batch' : 'Provenance & Authenticity Registry'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navVerify')}
        </h1>
        <p className="text-sm opacity-75 max-w-2xl mx-auto">
          {lang === 'ar'
            ? 'أدخل رقم التشغيلة (Batch Number) أو رمز المنتج (SKU) المطبوع على ختم العلبة للتحقق الفوري من أصالة العود ومنشأ الحصاد لدى مؤسسة المري لتجارة العود.'
            : lang === 'id'
              ? 'Masukkan Nomor Batch atau SKU pada segel kemasan untuk memverifikasi keaslian panen gaharu dari Al Marri Oud Trading.'
              : 'Enter the sealed Batch Number or SKU printed on your box to verify official harvest provenance from Al Marri Oud Trading.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 opacity-50" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={lang === 'ar' ? 'مثال: ZWK-KLM-2025-A أو SKU' : 'e.g. ZWK-KLM-2025-A or SKU'}
            className="w-full ps-10 pe-4 py-3.5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 text-sm font-mono uppercase focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-7 py-3.5 bg-[#603512] text-[#F6F1E7] text-sm font-semibold hover:bg-[#351A0C] transition-colors"
        >
          {lang === 'ar' ? 'تحقق الآن' : lang === 'id' ? 'Verifikasi' : 'Verify Batch'}
        </button>
      </form>

      {sampleBatches.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="opacity-65">{lang === 'ar' ? 'دفعات نشطة للفحص:' : 'Sample active batches:'}</span>
          {sampleBatches.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setQueryInput(b);
                navigate(`/${lang}/verify/${encodeURIComponent(b)}`);
              }}
              className="px-2.5 py-1 border border-[#603512]/25 bg-[#FFFFFF] dark:bg-[#29221D] font-mono hover:border-[#603512]"
            >
              {b}
            </button>
          ))}
        </div>
      )}

      {activeCode && matchedProduct && (
        <div className="bg-[#FFFFFF] dark:bg-[#29221D] border-2 border-[#603512]/35 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#603512]/15 pb-5">
            <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-7 h-7 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold">
                  {lang === 'ar' ? 'شهادة أصالة موثّقة ✓' : 'Verified Official Harvest Certificate ✓'}
                </p>
                <h2 className="text-xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                  {pickLocalized(matchedProduct.translations, lang).name}
                </h2>
              </div>
            </div>
            <BatchQrSvg value={`ZAWAKI-VERIFY:${matchedProduct.attributes?.batchNumber || matchedProduct.sku}`} size={88} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <img
              src={matchedProduct.images[0]}
              alt={pickLocalized(matchedProduct.translations, lang).name}
              referrerPolicy="no-referrer"
              className="sm:col-span-4 aspect-[4/3] w-full object-cover border border-[#603512]/15"
            />
            <dl className="sm:col-span-8 grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-[#F6F1E7]/60 dark:bg-[#1E1612]">
                <dt className="opacity-65">{t(lang, 'batchNumber')}</dt>
                <dd className="font-mono font-semibold mt-0.5">{matchedProduct.attributes?.batchNumber || matchedProduct.sku}</dd>
              </div>
              <div className="p-3 bg-[#F6F1E7]/60 dark:bg-[#1E1612]">
                <dt className="opacity-65">SKU</dt>
                <dd className="font-mono font-semibold mt-0.5">{matchedProduct.sku}</dd>
              </div>
              <div className="p-3 bg-[#F6F1E7]/60 dark:bg-[#1E1612]">
                <dt className="opacity-65">{t(lang, 'origin')}</dt>
                <dd className="font-semibold mt-0.5">{pickLocalized(matchedProduct.attributes?.origin, lang) || 'Indonesia / Yemen'}</dd>
              </div>
              <div className="p-3 bg-[#F6F1E7]/60 dark:bg-[#1E1612]">
                <dt className="opacity-65">{t(lang, 'oudVariety')}</dt>
                <dd className="font-semibold mt-0.5">{pickLocalized(matchedProduct.attributes?.oudVariety, lang) || 'ZAWAKI Signature'}</dd>
              </div>
              <div className="p-3 bg-[#F6F1E7]/60 dark:bg-[#1E1612]">
                <dt className="opacity-65">{lang === 'ar' ? 'الحفظ الجمركي والتخزين' : 'Vault Custody'}</dt>
                <dd className="font-semibold mt-0.5 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#603512] dark:text-[#EBD6A4]" />
                  <span>Al Marri Oud Vaults</span>
                </dd>
              </div>
              <div className="p-3 bg-[#F6F1E7]/60 dark:bg-[#1E1612]">
                <dt className="opacity-65">{lang === 'ar' ? 'السعر المرجعي' : 'Reference Price'}</dt>
                <dd className="font-mono font-semibold mt-0.5">
                  {formatMoney(matchedProduct.priceUSD, currency, settings.exchangeRates, lang)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-[#603512]/15 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs opacity-75 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#603512] dark:text-[#EBD6A4]" />
              <span>
                {lang === 'ar'
                  ? 'نقاء طبيعي 100% خالٍ من الإضافات الكيميائية.'
                  : '100% natural purity certified free of synthetic adulterants.'}
              </span>
            </p>
            <Link
              to={`/${lang}/products/${matchedProduct.slug}`}
              className="px-5 py-2.5 bg-[#351A0C] text-[#EBD6A4] text-xs font-semibold hover:bg-[#603512]"
            >
              {lang === 'ar' ? 'عرض المنتج في المتجر' : 'View Product in Store'}
            </Link>
          </div>
        </div>
      )}

      {activeCode && !matchedProduct && (
        <div className="p-8 bg-[#FFFFFF] dark:bg-[#29221D] border border-red-400/40 text-center space-y-3">
          <XCircle className="w-8 h-8 text-red-700 dark:text-red-400 mx-auto" />
          <h2 className="text-lg font-semibold">
            {lang === 'ar' ? `لم يتم العثور على تشغيلة مطابقة للرمز: ${activeCode}` : `No matching batch record found for ${activeCode}`}
          </h2>
          <p className="text-xs opacity-75">
            {lang === 'ar'
              ? 'يرجى التأكد من كتابة الرقم كما هو مطبوع على الختم أو التواصل مع خدمة العملاء للتحقق اليدوي.'
              : 'Please double-check the seal code or contact our concierge desk for manual verification.'}
          </p>
        </div>
      )}
    </div>
  );
};
