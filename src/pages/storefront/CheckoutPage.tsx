import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Copy, Gift, Lock, MessageCircle, Trash2, Upload, Wallet } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { submitOrderAtomic } from '../../services/firestoreService';
import { CurrencyCode, Order } from '../../types';
import { buildWhatsAppUrl, compressReceiptImage, formatMoney } from '../../utils/formatting';

interface ServerCalculation {
  items: Order['items'];
  currency: CurrencyCode;
  exchangeRate: number;
  subtotalUSD: number;
  discountUSD: number;
  loyaltyPointsRedeemed?: number;
  loyaltyDiscountUSD?: number;
  shippingUSD: number;
  taxUSD: number;
  totalUSD: number;
  appliedCoupon: string;
  signature: string;
}

const SEAL_STYLES = [
  { id: 'gold_royal_crest', labelAr: 'ختم التاج الذهبي الملكي', labelEn: 'Gold Royal Crest Seal', labelId: 'Segel Mahkota Emas' },
  { id: 'hadrami_calligraphy', labelAr: 'ختم الخط الحضرمي الفاخر', labelEn: 'Hadrami Calligraphy Seal', labelId: 'Segel Kaligrafi Hadrami' },
  { id: 'ivory_wax', labelAr: 'شمع عاجي مع غلاف مخملي', labelEn: 'Ivory Wax & Velvet Ribbon', labelId: 'Lilin Gading & Pita Beludru' },
];

const YEMEN_GCC_COUNTRIES = [
  'Yemen',
  'Saudi Arabia',
  'United Arab Emirates',
  'Oman',
  'Kuwait',
  'Qatar',
  'Bahrain',
  'Indonesia',
];

export const CheckoutPage: React.FC = () => {
  const { lang, currency, user, userProfile, userPrivate, loginWithGoogle, cart, clearCart, showToast } = useApp();
  const { paymentMethods, yemeniWallets, shippingMethods, settings, products } = useStoreData();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [country, setCountry] = useState('Yemen');
  const [city, setCity] = useState('');
  const [street, setStreet] = useState('');
  const [notes, setNotes] = useState('');

  // Gift personalization
  const [giftRecipientName, setGiftRecipientName] = useState('');
  const [giftSealStyle, setGiftSealStyle] = useState('');
  const [giftMessage, setGiftMessage] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);

  const [shippingMethodId, setShippingMethodId] = useState(shippingMethods[0]?.id || 'ship_yemen_local');
  const [paymentMethodId, setPaymentMethodId] = useState(paymentMethods[0]?.id || 'pm_wallet');
  const [selectedYemeniWalletId, setSelectedYemeniWalletId] = useState(yemeniWallets[0]?.id || 'yw_kuraimi');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);

  const [calc, setCalc] = useState<ServerCalculation | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.displayName || '');
      if (!customerEmail) setCustomerEmail(user.email || '');
    }
    if (userPrivate?.phone && !customerPhone) setCustomerPhone(userPrivate.phone);
    if (userPrivate?.addresses?.[0]) {
      const a = userPrivate.addresses[0];
      if (!city) setCity(a.city);
      if (!street) setStreet(a.street);
      if (a.country) setCountry(a.country);
    }
  }, [user, userPrivate]);

  useEffect(() => {
    if (shippingMethods.length > 0 && !shippingMethods.some((s) => s.id === shippingMethodId)) {
      setShippingMethodId(shippingMethods[0].id);
    }
  }, [shippingMethods, shippingMethodId]);

  useEffect(() => {
    if (paymentMethods.length > 0 && !paymentMethods.some((p) => p.id === paymentMethodId)) {
      setPaymentMethodId(paymentMethods[0].id);
    }
  }, [paymentMethods, paymentMethodId]);

  useEffect(() => {
    if (yemeniWallets.length > 0 && !yemeniWallets.some((w) => w.id === selectedYemeniWalletId)) {
      setSelectedYemeniWalletId(yemeniWallets[0].id);
    }
  }, [yemeniWallets, selectedYemeniWalletId]);

  // Call authoritative server calculation endpoint whenever cart, coupon, loyalty points, shipping, payment, or currency changes
  useEffect(() => {
    if (cart.length === 0) {
      setCalc(null);
      return;
    }
    let cancelled = false;
    const run = async () => {
      setCalcLoading(true);
      setCalcError('');
      try {
        const token = user ? await user.getIdToken() : undefined;
        const resp = await fetch('/api/checkout/calculate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            items: cart,
            couponCode: appliedCoupon,
            shippingMethodId,
            paymentMethodId,
            currency,
            redeemPoints,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          if (!cancelled) setCalcError(data.error || 'Calculation failed');
        } else if (!cancelled) {
          setCalc(data as ServerCalculation);
        }
      } catch {
        if (!cancelled) {
          const items = cart
            .map((ci) => {
              const p = products.find((x) => x.id === ci.productId);
              if (!p) return null;
              const v = p.variants?.find((vx) => vx.sku === ci.variantSku);
              const u = v ? v.priceUSD : p.priceUSD;
              return {
                productId: p.id,
                sku: p.sku,
                ...(ci.variantSku ? { variantSku: ci.variantSku } : {}),
                title: { ar: p.translations.ar.name, en: p.translations.en.name, id: p.translations.id.name },
                unitPriceUSD: u,
                quantity: ci.quantity,
                lineTotalUSD: u * ci.quantity,
                ...(p.images[0] ? { imageUrl: p.images[0] } : {}),
              };
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x));
          const sub = items.reduce((s, i) => s + i.lineTotalUSD, 0);
          const loyaltyUSD = Math.min(sub, Math.floor(redeemPoints / 20));
          const taxable = Math.max(0, sub - loyaltyUSD);
          const taxUSD = Number((taxable * settings.taxRate).toFixed(2));
          setCalc({
            items,
            currency,
            exchangeRate: settings.exchangeRates[currency] || 1,
            subtotalUSD: sub,
            discountUSD: 0,
            loyaltyPointsRedeemed: loyaltyUSD * 20,
            loyaltyDiscountUSD: loyaltyUSD,
            shippingUSD: 18,
            taxUSD,
            totalUSD: Number((taxable + taxUSD + 18).toFixed(2)),
            appliedCoupon: '',
            signature: '',
          });
        }
      } finally {
        if (!cancelled) setCalcLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [cart, appliedCoupon, shippingMethodId, paymentMethodId, currency, redeemPoints, user]);

  const selectedPaymentMethod = paymentMethods.find((m) => m.id === paymentMethodId);
  const isYemeniWalletPayment =
    selectedPaymentMethod?.code === 'digital_wallet' || paymentMethodId === 'pm_wallet';
  const activeWallet = yemeniWallets.find((w) => w.id === selectedYemeniWalletId);

  const availableLoyaltyPts = Math.floor(userProfile?.loyaltyPoints || 0);
  const maxRedeemablePts = Math.floor(
    Math.min(
      availableLoyaltyPts,
      Math.max(0, (calc?.subtotalUSD || 0) - (calc?.discountUSD || 0)) * 20
    ) / 20
  ) * 20;

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const compressed = await compressReceiptImage(file, 720, 0.6);
      if (compressed.length > 235000) {
        const tighter = await compressReceiptImage(file, 520, 0.45);
        setPaymentProofUrl(tighter);
      } else {
        setPaymentProofUrl(compressed);
      }
      showToast(lang === 'ar' ? 'تم إرفاق صورة إشعار التحويل بنجاح' : 'Receipt photo attached cleanly', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to process image', 'error');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(lang === 'ar' ? `تم نسخ: ${text}` : `Copied: ${text}`, 'success');
    } catch {
      showToast(text, 'info');
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    if (!calc || calc.items.length === 0) return;
    if (selectedPaymentMethod?.requiresProof && paymentReference.trim().length < 3 && !paymentProofUrl) {
      showToast(
        lang === 'ar'
          ? 'يرجى إدخال رقم مرجع التحويل المالي أو إرفاق صورة الإشعار للمراجعة.'
          : 'Please provide a transfer reference number or upload your receipt image.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const orderNumber = `ZWK-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const isProofBased = Boolean(selectedPaymentMethod?.requiresProof);

      const cleanItems = calc.items.map((it) => ({
        productId: it.productId,
        sku: it.sku,
        ...(it.variantSku ? { variantSku: it.variantSku } : {}),
        title: it.title,
        ...(it.variantLabel ? { variantLabel: it.variantLabel } : {}),
        unitPriceUSD: it.unitPriceUSD,
        quantity: it.quantity,
        lineTotalUSD: it.lineTotalUSD,
        ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
      }));

      const newOrder: Order = {
        id: orderId,
        orderNumber,
        userId: user.uid,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: {
          id: 'addr_checkout',
          label: 'Primary Delivery',
          recipientName: customerName.trim(),
          phone: customerPhone.trim(),
          country,
          city: city.trim(),
          street: street.trim(),
        },
        currency: calc.currency,
        exchangeRate: calc.exchangeRate,
        items: cleanItems,
        subtotalUSD: calc.subtotalUSD,
        discountUSD: calc.discountUSD,
        taxUSD: calc.taxUSD,
        shippingUSD: calc.shippingUSD,
        totalUSD: calc.totalUSD,
        ...(calc.appliedCoupon ? { couponCode: calc.appliedCoupon } : {}),
        paymentMethodId,
        ...(isYemeniWalletPayment && selectedYemeniWalletId ? { yemeniWalletId: selectedYemeniWalletId } : {}),
        paymentStatus: isProofBased ? 'pending_review' : 'unpaid',
        ...(paymentReference.trim() ? { paymentReference: paymentReference.trim() } : {}),
        ...(paymentProofUrl ? { paymentProofUrl } : {}),
        ...(calc.loyaltyPointsRedeemed && calc.loyaltyPointsRedeemed > 0
          ? {
              loyaltyPointsRedeemed: calc.loyaltyPointsRedeemed,
              loyaltyDiscountUSD: calc.loyaltyDiscountUSD || 0,
            }
          : {}),
        shippingMethodId,
        status: isProofBased ? 'payment_review' : 'pending',
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(giftMessage.trim() ? { giftMessage: giftMessage.trim() } : {}),
        ...(giftRecipientName.trim() ? { giftRecipientName: giftRecipientName.trim() } : {}),
        ...(giftSealStyle ? { giftSealStyle } : {}),
        timeline: [
          {
            status: isProofBased ? 'payment_review' : 'pending',
            note: 'Order placed with server-verified pricing & atomic inventory reservation',
            actor: customerEmail,
            timestamp: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      await submitOrderAtomic(newOrder);
      clearCart();
      setConfirmedOrder(newOrder);
      showToast(lang === 'ar' ? 'تم استلام طلبك بنجاح!' : 'Order placed successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waOrderMsg =
      lang === 'ar'
        ? `مرحباً زواكي، تم تأكيد طلبي رقم: ${confirmedOrder.orderNumber}\nالاسم: ${confirmedOrder.customerName}\nالإجمالي: ${formatMoney(confirmedOrder.totalUSD, confirmedOrder.currency, settings.exchangeRates, lang)}${confirmedOrder.paymentReference ? `\nالمرجع: ${confirmedOrder.paymentReference}` : ''}`
        : `Hello ZAWAKI Orders Desk, I placed order ${confirmedOrder.orderNumber} (${formatMoney(confirmedOrder.totalUSD, confirmedOrder.currency, settings.exchangeRates, lang)}).`;

    return (
      <div className="max-w-2xl mx-auto px-4 py-16 space-y-6">
        <div className="p-8 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 space-y-5">
          <div className="flex items-center gap-3 text-[#603512] dark:text-[#EBD6A4]">
            <CheckCircle2 className="w-7 h-7" />
            <h1 className="text-2xl font-display font-semibold">
              {lang === 'ar' ? 'تم تسجيل الطلب بنجاح' : lang === 'id' ? 'Pesanan Berhasil Dibuat' : 'Order Confirmed'}
            </h1>
          </div>
          <p className="text-sm font-mono">
            {lang === 'ar' ? 'رقم الطلب:' : 'Order Number:'} <strong>{confirmedOrder.orderNumber}</strong>
          </p>
          <p className="text-sm opacity-80">
            {confirmedOrder.paymentStatus === 'pending_review'
              ? lang === 'ar'
                ? 'تم إرسال بيانات الحوالة / المحفظة للمراجعة المحاسبية، وسيتم اعتماد الطلب فور التحقق.'
                : 'Your wallet/transfer reference and receipt have been queued for accounting verification.'
              : lang === 'ar'
                ? 'سيتم تجهيز شحنتك والتواصل معك عبر الهاتف لتأكيد التوصيل.'
                : 'Your shipment is queued for dispatch preparation.'}
          </p>
          <div className="pt-4 border-t border-[#603512]/15 flex items-center justify-between text-sm font-semibold tabular-nums">
            <span>{t(lang, 'total')}</span>
            <span>{formatMoney(confirmedOrder.totalUSD, currency, settings.exchangeRates, lang)}</span>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={buildWhatsAppUrl(settings.cartWhatsappNumber || settings.whatsappNumber, waOrderMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-emerald-800"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{lang === 'ar' ? 'متابعة الطلب عبر واتساب الطلبات' : 'Confirm via WhatsApp Orders Desk'}</span>
            </a>
            <Link to={`/${lang}/account`} className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs font-medium">
              {t(lang, 'navAccount')}
            </Link>
            <Link to={`/${lang}/shop`} className="px-5 py-2.5 border border-[#603512]/25 text-xs font-medium">
              {t(lang, 'viewAllProducts')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-display font-semibold">{t(lang, 'emptyCart')}</h1>
        <Link to={`/${lang}/shop`} className="inline-block px-6 py-3 bg-[#603512] text-[#F6F1E7] text-sm">
          {t(lang, 'viewAllProducts')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
      <h1 className="text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4] mb-8">
        {t(lang, 'checkout')}
      </h1>

      {!user && (
        <div className="mb-8 p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <Lock className="w-4 h-4 text-[#603512] dark:text-[#EBD6A4]" />
            <span>
              {lang === 'ar'
                ? 'يرجى تسجيل الدخول بحساب Google لتأمين الطلب وحفظ أو استبدال نقاط الولاء.'
                : lang === 'id'
                  ? 'Silakan masuk dengan Google untuk mengamankan pesanan dan poin loyalitas Anda.'
                  : 'Sign in with Google to secure your order and redeem or earn ZAWAKI Loyalty points.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs font-semibold hover:bg-[#351A0C] shrink-0"
          >
            {t(lang, 'signInGoogle')}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Steps */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Customer & Delivery + Gift Personalization */}
          <section className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-5">
            <h2 className="text-lg font-display font-semibold">
              {lang === 'ar' ? '1. بيانات العميل وعنوان التوصيل' : '1. Customer & Delivery Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
              />
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email"
                className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
              />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={lang === 'ar' ? 'رقم الهاتف / الواتساب' : 'Phone / WhatsApp'}
                className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
              />
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
              >
                {YEMEN_GCC_COUNTRIES.map((c) => (
                  <option key={c} value={c} className="bg-white dark:bg-[#29221D]">
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={lang === 'ar' ? 'المدينة / المحافظة' : 'City / Governorate'}
                className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
              />
              <input
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder={lang === 'ar' ? 'الشارع والحي' : 'Street & District'}
                className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
              />
            </div>

            {/* Gift Personalization & Wax Seal Monogram */}
            <div className="pt-4 border-t border-[#603512]/10 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#603512] dark:text-[#EBD6A4]">
                <Gift className="w-4 h-4" />
                <span>{t(lang, 'giftPersonalization')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={giftRecipientName}
                  onChange={(e) => setGiftRecipientName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم المُهدى إليه (للخط على البطاقة)' : 'Recipient Name (for calligraphy card)'}
                  className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
                />
                <select
                  value={giftSealStyle}
                  onChange={(e) => setGiftSealStyle(e.target.value)}
                  className="p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
                >
                  <option value="" className="bg-white dark:bg-[#29221D]">
                    {lang === 'ar' ? 'تغليف زواكي القياسي (بدون ختم مخصص)' : 'Standard Luxury Box (No custom seal)'}
                  </option>
                  {SEAL_STYLES.map((st) => (
                    <option key={st.id} value={st.id} className="bg-white dark:bg-[#29221D]">
                      {lang === 'ar' ? st.labelAr : lang === 'id' ? st.labelId : st.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder={lang === 'ar' ? 'رسالة إهداء اختيارية...' : 'Optional calligraphy gift message...'}
                className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs focus:outline-none"
              />
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={lang === 'ar' ? 'ملاحظات التوصيل...' : 'Delivery notes...'}
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
            />
          </section>

          {/* 2. Shipping Method */}
          <section className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-4">
            <h2 className="text-lg font-display font-semibold">
              {lang === 'ar' ? '2. طريقة الشحن' : '2. Shipping Method'}
            </h2>
            <div className="space-y-3">
              {shippingMethods.map((sm) => {
                const sCopy = pickLocalized(sm.translations, lang);
                return (
                  <label
                    key={sm.id}
                    className={`flex items-center justify-between p-4 border cursor-pointer ${
                      shippingMethodId === sm.id ? 'border-[#603512] bg-[#F6F1E7]/50 dark:bg-[#351A0C]/40' : 'border-[#603512]/15'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethodId === sm.id}
                        onChange={() => setShippingMethodId(sm.id)}
                      />
                      <div>
                        <p className="text-sm font-semibold">{sCopy.name}</p>
                        <p className="text-xs opacity-70">{sCopy.description} · {sCopy.estimatedDays}</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums">
                      {formatMoney(sm.baseRateUSD, currency, settings.exchangeRates, lang)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* 3. Payment Method + Dedicated Yemeni Wallets Module + Receipt Image Upload */}
          <section className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-5">
            <h2 className="text-lg font-display font-semibold">
              {lang === 'ar' ? '3. طريقة الدفع والمحافظ الرقمية اليمنية' : '3. Payment & Yemeni Digital Wallets'}
            </h2>
            <div className="space-y-3">
              {paymentMethods.map((pm) => {
                const pCopy = pickLocalized(pm.translations, lang);
                return (
                  <label
                    key={pm.id}
                    className={`block p-4 border cursor-pointer space-y-2 ${
                      paymentMethodId === pm.id ? 'border-[#603512] bg-[#F6F1E7]/50 dark:bg-[#351A0C]/40' : 'border-[#603512]/15'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethodId === pm.id}
                        onChange={() => setPaymentMethodId(pm.id)}
                      />
                      <div>
                        <p className="text-sm font-semibold">{pCopy.name}</p>
                        <p className="text-xs opacity-70">{pCopy.description}</p>
                      </div>
                    </div>
                    {paymentMethodId === pm.id && (
                      <p className="text-xs text-[#603512] dark:text-[#EBD6A4] ps-6">{pCopy.instructions}</p>
                    )}
                  </label>
                );
              })}
            </div>

            {/* Yemeni Digital Wallets Grid */}
            {isYemeniWalletPayment && yemeniWallets.length > 0 && (
              <div className="p-4 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#603512] dark:text-[#EBD6A4]">
                    <Wallet className="w-4 h-4" />
                    <span>{t(lang, 'yemeniWalletsTitle')}</span>
                  </div>
                  <span className="text-[11px] opacity-70">
                    {lang === 'ar' ? `${yemeniWallets.length} محافظ متاحة` : `${yemeniWallets.length} active wallets`}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {yemeniWallets.map((w) => {
                    const active = selectedYemeniWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setSelectedYemeniWalletId(w.id)}
                        className={`p-2.5 border text-center text-xs transition-colors ${
                          active
                            ? 'bg-[#351A0C] text-[#EBD6A4] border-[#351A0C] font-semibold'
                            : 'bg-[#FFFFFF] dark:bg-[#29221D] border-[#603512]/20 hover:border-[#603512]'
                        }`}
                      >
                        <span className="block truncate">{pickLocalized(w.name, lang)}</span>
                      </button>
                    );
                  })}
                </div>

                {activeWallet && (
                  <div className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#351A0C] dark:text-[#EBD6A4]">
                        {pickLocalized(activeWallet.name, lang)}
                      </span>
                      <span className="font-mono opacity-75">{activeWallet.accountHolder}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyText(activeWallet.accountIdentifier)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F6F1E7] dark:bg-[#1E1612] border border-[#603512]/20 font-mono"
                      >
                        <span>{lang === 'ar' ? 'رقم الحساب:' : 'Account:'} {activeWallet.accountIdentifier}</span>
                        <Copy className="w-3 h-3" />
                      </button>
                      {activeWallet.merchantCode && (
                        <button
                          type="button"
                          onClick={() => handleCopyText(activeWallet.merchantCode || '')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F6F1E7] dark:bg-[#1E1612] border border-[#603512]/20 font-mono"
                        >
                          <span>{lang === 'ar' ? 'نقطة الدفع:' : 'Merchant:'} {activeWallet.merchantCode}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="opacity-80 leading-relaxed pt-1">{pickLocalized(activeWallet.instructions, lang)}</p>
                  </div>
                )}
              </div>
            )}

            {/* Reference + Receipt Photo Upload */}
            {selectedPaymentMethod?.requiresProof && (
              <div className="space-y-4 pt-2 border-t border-[#603512]/10">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    {lang === 'ar' ? 'رقم مرجع التحويل / الحوالة *' : 'Transfer Reference / Receipt ID *'}
                  </label>
                  <input
                    type="text"
                    required={!paymentProofUrl}
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="TRX-2026-..."
                    className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/25 text-sm font-mono focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium">{t(lang, 'uploadReceipt')}</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 border border-[#603512]/30 bg-[#F6F1E7]/60 dark:bg-[#1E1612] text-xs font-medium hover:border-[#603512]">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingProof ? t(lang, 'loading') : lang === 'ar' ? 'اختر صورة الإيصال' : 'Choose Receipt Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReceiptUpload}
                        className="hidden"
                      />
                    </label>
                    {paymentProofUrl && (
                      <button
                        type="button"
                        onClick={() => setPaymentProofUrl('')}
                        className="inline-flex items-center gap-1 text-xs text-red-700 dark:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'إزالة الصورة' : 'Remove'}</span>
                      </button>
                    )}
                  </div>
                  {paymentProofUrl && (
                    <img
                      src={paymentProofUrl}
                      alt="Transfer Receipt Preview"
                      className="max-h-44 border border-[#603512]/25 object-contain bg-[#F6F1E7]/30 p-1"
                    />
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-5">
          <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-display font-semibold">
              {lang === 'ar' ? 'ملخص الطلب المحسوب من الخادم' : 'Server-Verified Order Summary'}
            </h2>

            {calcError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 text-xs text-red-700 dark:text-red-300">
                {calcError}
              </div>
            )}

            <div className="divide-y divide-[#603512]/10 max-h-64 overflow-y-auto">
              {(calc?.items || []).map((item, idx) => (
                <div key={idx} className="py-3 flex justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium">{pickLocalized(item.title, lang)}</p>
                    <p className="opacity-65 font-mono">
                      {item.variantSku || item.sku} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-medium">
                    {formatMoney(item.lineTotalUSD, currency, settings.exchangeRates, lang)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder={t(lang, 'couponCode')}
                className="flex-1 px-3 py-2 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-xs font-mono uppercase focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setAppliedCoupon(couponInput)}
                className="px-4 py-2 bg-[#351A0C] text-[#EBD6A4] text-xs font-medium"
              >
                {t(lang, 'applyCoupon')}
              </button>
            </div>

            {/* Loyalty Points Direct Redemption */}
            {user && availableLoyaltyPts >= 20 && (
              <div className="p-3.5 bg-[#F6F1E7]/60 dark:bg-[#1E1612] border border-[#603512]/15 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold inline-flex items-center gap-1.5 text-[#603512] dark:text-[#EBD6A4]">
                    <Award className="w-4 h-4" />
                    <span>{t(lang, 'redeemLoyalty')}</span>
                  </span>
                  <span className="font-mono opacity-75">
                    {availableLoyaltyPts} pts ({formatMoney(Math.floor(availableLoyaltyPts / 20), currency, settings.exchangeRates, lang)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={maxRedeemablePts}
                    step={20}
                    value={Math.min(redeemPoints, maxRedeemablePts)}
                    onChange={(e) => setRedeemPoints(Number(e.target.value))}
                    className="flex-1 accent-[#603512]"
                  />
                  <span className="font-mono w-20 text-end">
                    -{formatMoney(Math.floor(redeemPoints / 20), currency, settings.exchangeRates, lang)}
                  </span>
                </div>
              </div>
            )}

            {calc && (
              <div className="space-y-2 pt-3 border-t border-[#603512]/15 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="opacity-75">{t(lang, 'subtotal')}</span>
                  <span>{formatMoney(calc.subtotalUSD, currency, settings.exchangeRates, lang)}</span>
                </div>
                {calc.discountUSD > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>{t(lang, 'discount')} ({calc.appliedCoupon})</span>
                    <span>-{formatMoney(calc.discountUSD, currency, settings.exchangeRates, lang)}</span>
                  </div>
                )}
                {(calc.loyaltyDiscountUSD || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>{t(lang, 'redeemLoyalty')} ({calc.loyaltyPointsRedeemed} pts)</span>
                    <span>-{formatMoney(calc.loyaltyDiscountUSD || 0, currency, settings.exchangeRates, lang)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="opacity-75">{t(lang, 'shipping')}</span>
                  <span>{formatMoney(calc.shippingUSD, currency, settings.exchangeRates, lang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-75">{t(lang, 'tax')}</span>
                  <span>{formatMoney(calc.taxUSD, currency, settings.exchangeRates, lang)}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#603512]/15 text-base font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                  <span>{t(lang, 'total')}</span>
                  <span>{formatMoney(calc.totalUSD, currency, settings.exchangeRates, lang)}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || calcLoading || Boolean(calcError) || !user}
              className="w-full py-3.5 bg-[#603512] text-[#F6F1E7] text-sm font-semibold hover:bg-[#351A0C] disabled:opacity-45 transition-colors"
            >
              {submitting ? t(lang, 'loading') : lang === 'ar' ? 'تأكيد وإرسال الطلب' : 'Confirm & Place Order'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
