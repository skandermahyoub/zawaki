import React, { useMemo, useState } from 'react';
import { Award, Building2, CheckCircle2, Lock, Minus, Plus, Send } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { saveDocument } from '../../services/firestoreService';
import { B2BQuote, B2BQuoteItem } from '../../types';
import { formatMoney } from '../../utils/formatting';

const TIERS: {
  id: B2BQuote['tier'];
  discountPct: number;
  minUSD: number;
  titleAr: string;
  titleEn: string;
  titleId: string;
  descAr: string;
  descEn: string;
}[] = [
  {
    id: 'silver_wholesale',
    discountPct: 15,
    minUSD: 500,
    titleAr: 'تاجر جملة فضي (15% خصم)',
    titleEn: 'Silver Wholesale (15% Off)',
    titleId: 'Grosir Silver (Diskon 15%)',
    descAr: 'للمحلات والمتاجر المتخصصة بدءاً من 500 دولار',
    descEn: 'Boutiques & specialty perfumeries ($500+ USD)',
  },
  {
    id: 'gold_hospitality',
    discountPct: 22,
    minUSD: 1500,
    titleAr: 'ضيافة وفنادق ذهبي (22% خصم)',
    titleEn: 'Gold Hospitality (22% Off)',
    titleId: 'Hospitality Gold (Diskon 22%)',
    descAr: 'للفنادق والمجالس والمنتجعات في اليمن والخليج ($1,500+)',
    descEn: 'Hotels, royal majlis & corporate gifting ($1,500+ USD)',
  },
  {
    id: 'royal_distributor',
    discountPct: 30,
    minUSD: 4000,
    titleAr: 'موزع إقليمي ملكي (30% خصم)',
    titleEn: 'Royal Distributor (30% Off)',
    titleId: 'Distributor Royal (Diskon 30%)',
    descAr: 'للموزعين المعتمدين والطلبات الكبيرة ($4,000+)',
    descEn: 'Authorized regional distributors ($4,000+ USD)',
  },
];

export const B2BPortalPage: React.FC = () => {
  const { lang, currency, user, loginWithGoogle, showToast } = useApp();
  const { products, settings } = useStoreData();

  const [tier, setTier] = useState<B2BQuote['tier']>('gold_hospitality');
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    if (products[0]) init[products[0].id] = 5;
    return init;
  });
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Yemen');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<B2BQuote | null>(null);

  const selectedTier = TIERS.find((x) => x.id === tier) || TIERS[1];

  const quoteItems: B2BQuoteItem[] = useMemo(() => {
    return products
      .filter((p) => (quantities[p.id] || 0) > 0)
      .map((p) => {
        const qty = quantities[p.id] || 0;
        const discountedUnit = Number((p.priceUSD * (1 - selectedTier.discountPct / 100)).toFixed(2));
        return {
          productId: p.id,
          sku: p.sku,
          name: pickLocalized(p.translations, lang).name,
          quantity: qty,
          unitPriceUSD: p.priceUSD,
          discountedUnitPriceUSD: discountedUnit,
        };
      });
  }, [products, quantities, selectedTier, lang]);

  const estimatedTotalUSD = useMemo(
    () => Number(quoteItems.reduce((sum, it) => sum + it.discountedUnitPriceUSD * it.quantity, 0).toFixed(2)),
    [quoteItems]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    if (quoteItems.length === 0) {
      showToast(lang === 'ar' ? 'يرجى تحديد منتج واحد على الأقل.' : 'Please select at least one product.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const id = `b2b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const quoteNumber = `B2B-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const payload: B2BQuote = {
        id,
        quoteNumber,
        userId: user.uid,
        companyName: companyName.trim(),
        contactName: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country: country.trim(),
        tier,
        estimatedTotalUSD,
        items: quoteItems,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      await saveDocument('b2b_quotes', id, payload as unknown as Record<string, unknown>);
      setSubmittedQuote(payload);
      showToast(
        lang === 'ar' ? 'تم استلام طلب تسعير الجملة بنجاح!' : 'Wholesale RFQ submitted successfully!',
        'success'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedQuote) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="p-8 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 space-y-4">
          <div className="flex items-center gap-3 text-[#603512] dark:text-[#EBD6A4]">
            <CheckCircle2 className="w-7 h-7" />
            <h1 className="text-2xl font-display font-semibold">
              {lang === 'ar' ? 'تم تسجيل طلب عرض السعر التجاري' : 'Wholesale RFQ Submitted'}
            </h1>
          </div>
          <p className="text-sm font-mono">
            {lang === 'ar' ? 'رقم العرض:' : 'Quote Reference:'} <strong>{submittedQuote.quoteNumber}</strong>
          </p>
          <p className="text-sm opacity-80">
            {lang === 'ar'
              ? 'سيقوم فريق المبيعات التجارية في مؤسسة المري لتجارة العود بمراجعة الكميات وإرسال الفاتورة التقديرية المخصصة لكم.'
              : 'Our Al Marri Oud Trading wholesale desk will review your quantities and issue a formal commercial proforma.'}
          </p>
          <p className="text-sm font-semibold tabular-nums">
            {t(lang, 'total')}: {formatMoney(submittedQuote.estimatedTotalUSD, currency, settings.exchangeRates, lang)}
          </p>
          <button
            type="button"
            onClick={() => setSubmittedQuote(null)}
            className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs font-semibold"
          >
            {lang === 'ar' ? 'إنشاء طلب جديد' : 'Submit Another Quote'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-10">
      <div className="space-y-3 border-b border-[#603512]/15 pb-6">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#603512] dark:text-[#EBD6A4]">
          <Building2 className="w-4 h-4" />
          <span>{lang === 'ar' ? 'بوابة الشراكات والضيافة B2B' : 'ZAWAKI Hospitality & Wholesale Division'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navB2B')}
        </h1>
        <p className="text-sm opacity-75 max-w-3xl">
          {lang === 'ar'
            ? 'تسعير متدرج مخصص للتجار والفنادق والقصور والموزعين في اليمن ودول الخليج العربي مع تغليف مخصص وشحن مؤمّن.'
            : 'Tiered wholesale allocation for retailers, luxury hotels, royal majlis, and regional distributors across Yemen and the GCC.'}
        </p>
      </div>

      {/* Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {TIERS.map((tr) => {
          const active = tier === tr.id;
          return (
            <button
              key={tr.id}
              type="button"
              onClick={() => setTier(tr.id)}
              className={`p-5 text-start border transition-colors space-y-2 ${
                active
                  ? 'bg-[#351A0C] text-[#F6F1E7] border-[#351A0C]'
                  : 'bg-[#FFFFFF] dark:bg-[#29221D] border-[#603512]/20 hover:border-[#603512]'
              }`}
            >
              <div className="flex items-center justify-between">
                <Award className={`w-5 h-5 ${active ? 'text-[#EBD6A4]' : 'text-[#603512] dark:text-[#EBD6A4]'}`} />
                <span className="font-mono text-xs font-semibold">{tr.discountPct}% OFF</span>
              </div>
              <h2 className="text-base font-display font-semibold">
                {lang === 'ar' ? tr.titleAr : lang === 'id' ? tr.titleId : tr.titleEn}
              </h2>
              <p className="text-xs opacity-75">{lang === 'ar' ? tr.descAr : tr.descEn}</p>
            </button>
          );
        })}
      </div>

      {!user && (
        <div className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <Lock className="w-4 h-4 text-[#603512] dark:text-[#EBD6A4]" />
            <span>
              {lang === 'ar'
                ? 'سجل الدخول بحساب Google لإرسال طلب تسعير الجملة الرسمي.'
                : 'Sign in with Google to submit a verified B2B wholesale quotation request.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs font-semibold"
          >
            {t(lang, 'signInGoogle')}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Product Matrix */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-display font-semibold">
            {lang === 'ar' ? '1. اختر المنتجات وكميات الجملة' : '1. Select Wholesale Allocation'}
          </h2>
          <div className="bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 divide-y divide-[#603512]/10">
            {products.map((p) => {
              const qty = quantities[p.id] || 0;
              const discPrice = p.priceUSD * (1 - selectedTier.discountPct / 100);
              return (
                <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.images[0]}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 object-cover border border-[#603512]/15 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{pickLocalized(p.translations, lang).name}</p>
                      <p className="text-xs opacity-65 font-mono">{p.sku}</p>
                      <div className="flex items-center gap-2 text-xs tabular-nums mt-0.5">
                        <span className="font-semibold text-[#603512] dark:text-[#EBD6A4]">
                          {formatMoney(discPrice, currency, settings.exchangeRates, lang)}
                        </span>
                        <span className="line-through opacity-50">
                          {formatMoney(p.priceUSD, currency, settings.exchangeRates, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex items-center border border-[#603512]/25 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuantities((prev) => ({ ...prev, [p.id]: Math.max(0, (prev[p.id] || 0) - 1) }))}
                      className="p-2 hover:bg-[#603512]/10"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={qty}
                      onChange={(e) => setQuantities((prev) => ({ ...prev, [p.id]: Math.max(0, Number(e.target.value)) }))}
                      className="w-12 text-center text-xs font-mono bg-transparent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantities((prev) => ({ ...prev, [p.id]: (prev[p.id] || 0) + 1 }))}
                      className="p-2 hover:bg-[#603512]/10"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Company Details & Summary */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-4">
            <h2 className="text-lg font-display font-semibold">
              {lang === 'ar' ? '2. بيانات المنشأة وطلب التسعير' : '2. Business Details & RFQ'}
            </h2>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم الشركة / الفندق / المحل' : 'Company / Hotel / Store Name'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
            />
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder={lang === 'ar' ? 'اسم المسؤول' : 'Contact Person'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
                className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
              />
            </div>
            <input
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder={lang === 'ar' ? 'الدولة والمدينة (مثال: اليمن - صنعاء / الرياض)' : 'Country & City'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
            />
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={lang === 'ar' ? 'متطلبات التغليف الخاص أو الشحن...' : 'Custom branding, wax seal, or freight requirements...'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
            />

            <div className="pt-3 border-t border-[#603512]/15 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="opacity-75">{lang === 'ar' ? 'عدد الأصناف المختارة' : 'Selected Lines'}</span>
                <span className="font-mono">{quoteItems.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-75">{lang === 'ar' ? 'خصم الفئة' : 'Tier Discount'}</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">-{selectedTier.discountPct}%</span>
              </div>
              <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#603512]/10">
                <span>{lang === 'ar' ? 'التكلفة التقديرية' : 'Estimated Total'}</span>
                <span className="font-mono tabular-nums text-[#603512] dark:text-[#EBD6A4]">
                  {formatMoney(estimatedTotalUSD, currency, settings.exchangeRates, lang)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !user || quoteItems.length === 0}
              className="w-full py-3.5 bg-[#603512] text-[#F6F1E7] text-sm font-semibold hover:bg-[#351A0C] disabled:opacity-45 inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إرسال طلب تسعير الجملة' : 'Submit Wholesale Quote Request'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
