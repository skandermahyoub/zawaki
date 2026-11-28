import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageSquare, Sparkles, Gift } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { saveDocument } from '../../services/firestoreService';
import { SupportTicket } from '../../types';
import { ProductCard } from '../../components/storefront/ProductCard';

export const ContactPage: React.FC = () => {
  const { lang, user, loginWithGoogle, showToast } = useApp();
  const { settings } = useStoreData();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('order_inquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    setSending(true);
    try {
      const now = new Date().toISOString();
      const id = `tkt_${Date.now()}`;
      const ticket: SupportTicket = {
        id,
        ticketNumber: `TKT-${String(Math.floor(1000 + Math.random() * 9000))}`,
        userId: user.uid,
        customerName: name || user.displayName || 'Customer',
        customerEmail: email || user.email || '',
        category,
        priority: 'medium',
        subject,
        message,
        orderNumber: orderNumber || undefined,
        status: 'open',
        replies: [],
        createdAt: now,
        updatedAt: now,
      };
      await saveDocument('support_tickets', id, ticket as unknown as Record<string, unknown>);
      setSubject('');
      setMessage('');
      showToast(lang === 'ar' ? 'تم استلام رسالتك وسيتم الرد قريباً.' : 'Your inquiry has been logged.', 'success');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">ZAWAKI Concierge</p>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navContact')}
        </h1>
        <div className="space-y-3 text-sm opacity-85 pt-2">
          <p><strong>Email:</strong> {settings.contactEmail}</p>
          <p className="font-mono"><strong>Phone:</strong> {settings.contactPhone}</p>
          <a
            href={`https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#351A0C] text-[#EBD6A4] text-xs font-semibold hover:bg-[#603512]"
          >
            <MessageSquare className="w-4 h-4" />
            <span>WhatsApp Concierge</span>
          </a>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 p-8 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-4"
      >
        <h2 className="text-xl font-display font-semibold">
          {lang === 'ar' ? 'إرسال تذكرة دعم أو استفسار' : 'Submit a Support Ticket'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'ar' ? 'الاسم' : 'Name'}
            className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
          >
            <option value="order_inquiry">{lang === 'ar' ? 'استفسار طلب' : 'Order Inquiry'}</option>
            <option value="product_advice">{lang === 'ar' ? 'استشارة عطرية' : 'Fragrance Consultation'}</option>
            <option value="complaint">{lang === 'ar' ? 'شكوى' : 'Complaint'}</option>
          </select>
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={lang === 'ar' ? 'رقم الطلب (اختياري)' : 'Order # (optional)'}
            className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm font-mono"
          />
        </div>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={lang === 'ar' ? 'الموضوع' : 'Subject'}
          className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
        />
        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={lang === 'ar' ? 'تفاصيل الرسالة...' : 'Message details...'}
          className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm"
        />
        <button
          type="submit"
          disabled={sending}
          className="px-6 py-3 bg-[#603512] text-[#F6F1E7] text-sm font-semibold hover:bg-[#351A0C]"
        >
          {user ? (lang === 'ar' ? 'إرسال' : 'Send Inquiry') : t(lang, 'signInGoogle')}
        </button>
      </form>
    </div>
  );
};

export const ScentFinderPage: React.FC = () => {
  const { lang } = useApp();
  const { products } = useStoreData();
  const [family, setFamily] = useState<'all' | 'oud_wood' | 'attar' | 'incense' | 'musk_perfume'>('all');
  const [occasion, setOccasion] = useState<'daily' | 'majlis' | 'evening'>('majlis');

  const recommendations = useMemo(() => {
    const available = products.filter((p) => p.stockQty - p.reservedQty > 0);
    return available.filter((p) => {
      if (family === 'oud_wood') return p.categoryId === 'cat_natural_oud';
      if (family === 'attar') return p.categoryId === 'cat_oud_oil' || p.categoryId === 'cat_perfume_oils';
      if (family === 'incense') return p.categoryId === 'cat_bakhoor' || p.categoryId === 'cat_oud_incense';
      if (family === 'musk_perfume') return p.categoryId === 'cat_musk' || p.categoryId === 'cat_perfumes';
      return true;
    });
  }, [products, family, occasion]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-10">
      <div className="space-y-3 border-b border-[#603512]/15 pb-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">
          <Sparkles className="w-4 h-4" />
          <span>ZAWAKI Bespoke</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold">{t(lang, 'scentFinder')}</h1>
        <p className="text-sm opacity-75 max-w-2xl">
          {lang === 'ar'
            ? 'اختر العائلة العطرية والمناسبة لنرشح لك الإصدارات المتوفرة فعلياً في مستودعاتنا.'
            : 'Select your preferred olfactory family and occasion to discover available creations.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#FFFFFF] dark:bg-[#29221D] p-6 border border-[#603512]/15">
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase">
            {lang === 'ar' ? 'العائلة العطرية ونوع المنتج' : 'Preferred Olfactory Family'}
          </label>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: lang === 'ar' ? 'الكل' : 'All' },
                { id: 'oud_wood', label: lang === 'ar' ? 'خشب العود الطبيعي' : 'Natural Agarwood' },
                { id: 'attar', label: lang === 'ar' ? 'أدهان العود' : 'Pure Oud Attars' },
                { id: 'incense', label: lang === 'ar' ? 'البخور الملكي' : 'Bakhoor & Incense' },
                { id: 'musk_perfume', label: lang === 'ar' ? 'المسك والعطور' : 'Perfumes & Musk' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFamily(f.id)}
                className={`px-3.5 py-2 text-xs border ${
                  family === f.id ? 'bg-[#603512] text-[#F6F1E7] border-[#603512]' : 'border-[#603512]/25'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase">
            {lang === 'ar' ? 'المناسبة' : 'Occasion'}
          </label>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'daily', label: lang === 'ar' ? 'استخدام يومي هادئ' : 'Daily Serenity' },
                { id: 'majlis', label: lang === 'ar' ? 'مجالس وضيافة' : 'Majlis & Hospitality' },
                { id: 'evening', label: lang === 'ar' ? 'سهرات ومناسبات رسمية' : 'Ceremonial Evening' },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setOccasion(o.id)}
                className={`px-3.5 py-2 text-xs border ${
                  occasion === o.id ? 'bg-[#351A0C] text-[#EBD6A4] border-[#351A0C]' : 'border-[#603512]/25'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
        {recommendations.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
};

export const GiftConciergePage: React.FC = () => {
  const { lang } = useApp();
  const { products } = useStoreData();
  const [budgetUSD, setBudgetUSD] = useState<number>(350);

  const giftOptions = useMemo(
    () =>
      products.filter(
        (p) => p.stockQty - p.reservedQty > 0 && p.priceUSD <= budgetUSD
      ),
    [products, budgetUSD]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-10">
      <div className="space-y-3 border-b border-[#603512]/15 pb-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">
          <Gift className="w-4 h-4" />
          <span>ZAWAKI Gifting</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold">{t(lang, 'giftConcierge')}</h1>
      </div>

      <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase">{lang === 'ar' ? 'الميزانية القصوى (دولار)' : 'Maximum Gift Budget (USD)'}</p>
          <p className="text-lg font-mono font-semibold text-[#603512] dark:text-[#EBD6A4]">${budgetUSD}</p>
        </div>
        <input
          type="range"
          min={60}
          max={600}
          step={20}
          value={budgetUSD}
          onChange={(e) => setBudgetUSD(Number(e.target.value))}
          className="w-64 accent-[#603512]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
        {giftOptions.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
};

export const CmsLegalPage: React.FC = () => {
  const { pageSlug } = useParams<{ pageSlug: string }>();
  const { lang } = useApp();
  const { pages } = useStoreData();
  const page = pages.find((p) => p.slug === pageSlug || p.id === pageSlug);
  const copy = page ? pickLocalized(page.translations, lang) : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
      <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
        {copy?.title || pageSlug}
      </h1>
      <p className="text-base leading-relaxed opacity-85 whitespace-pre-line">
        {copy?.body || t(lang, 'noResults')}
      </p>
    </div>
  );
};
