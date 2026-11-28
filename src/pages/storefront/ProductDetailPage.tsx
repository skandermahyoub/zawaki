import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BellRing, Check, Heart, Minus, Plus, QrCode, Scale, ShieldCheck, ShoppingBag, Sparkles, Star, Truck, ZoomIn, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { saveDocument } from '../../services/firestoreService';
import { Review, StockAlert } from '../../types';
import { formatDateLocalized, formatMoney } from '../../utils/formatting';
import { ProductCard } from '../../components/storefront/ProductCard';
import { BatchQrSvg } from './BatchVerifyPage';

const WEIGHT_UNITS = [
  { id: '1g', grams: 1, labelAr: '1 جم', labelEn: '1g', labelId: '1g' },
  { id: 'q_tola', grams: 2.916, labelAr: 'ربع تولة (2.9جم)', labelEn: '¼ Tola (2.9g)', labelId: '¼ Tola (2.9g)' },
  { id: 'h_tola', grams: 5.832, labelAr: 'نصف تولة (5.8جم)', labelEn: '½ Tola (5.8g)', labelId: '½ Tola (5.8g)' },
  { id: 'tola', grams: 11.664, labelAr: 'تولة كاملة (11.66جم)', labelEn: '1 Tola (11.66g)', labelId: '1 Tola (11.66g)' },
  { id: 'oqiya', grams: 30, labelAr: 'أوقية (30جم)', labelEn: '1 Oqiya (30g)', labelId: '1 Oqiya (30g)' },
  { id: '100g', grams: 100, labelAr: '100 جم ضيافة', labelEn: '100g Majlis', labelId: '100g Majlis' },
];

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    lang,
    currency,
    user,
    userPrivate,
    loginWithGoogle,
    addToCart,
    wishlistIds,
    toggleWishlist,
    recentlyViewedIds,
    trackRecentlyViewed,
    showToast,
  } = useApp();
  const { products, categories, reviews, settings } = useStoreData();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [selectedVariantSku, setSelectedVariantSku] = useState<string | undefined>(undefined);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // Interactive Tola/Oqiya calculator
  const [calcUnitId, setCalcUnitId] = useState<string>('tola');

  // Back-in-stock alert
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertEmail, setAlertEmail] = useState('');
  const [alertPhone, setAlertPhone] = useState('');
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertSubmitted, setAlertSubmitted] = useState(false);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariantSku(product.variants?.[0]?.sku);
      setSelectedImageIdx(0);
      setQuantity(1);
      setAlertSubmitted(false);
      trackRecentlyViewed(product.id);
    }
  }, [product?.id]);

  useEffect(() => {
    if (user?.email && !alertEmail) setAlertEmail(user.email);
    if (userPrivate?.phone && !alertPhone) setAlertPhone(userPrivate.phone);
  }, [user, userPrivate]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto py-24 px-6 text-center space-y-4">
        <h1 className="text-2xl font-display font-semibold">{t(lang, 'noResults')}</h1>
        <Link to={`/${lang}/shop`} className="inline-block px-6 py-2.5 bg-[#603512] text-[#F6F1E7] text-sm">
          {t(lang, 'viewAllProducts')}
        </Link>
      </div>
    );
  }

  const copy = pickLocalized(product.translations, lang);
  const category = categories.find((c) => c.id === product.categoryId);
  const activeVariant = product.variants?.find((v) => v.sku === selectedVariantSku);
  const displayPriceUSD = activeVariant ? activeVariant.priceUSD : product.priceUSD;
  const previousPriceUSD = activeVariant?.previousPriceUSD ?? product.previousPriceUSD;
  const displaySku = activeVariant ? activeVariant.sku : product.sku;
  const availableStock = activeVariant
    ? Math.min(activeVariant.stockQty, Math.max(0, product.stockQty - product.reservedQty))
    : Math.max(0, product.stockQty - product.reservedQty);

  const baseGrams = Math.max(
    1,
    Number(activeVariant?.weightGrams || product.weightGrams || activeVariant?.volumeMl || product.volumeMl || 12)
  );
  const selectedWeightPreset = WEIGHT_UNITS.find((u) => u.id === calcUnitId) || WEIGHT_UNITS[3];
  const calcEstimatedUSD = Number(((displayPriceUSD / baseGrams) * selectedWeightPreset.grams).toFixed(2));
  const isLiquidUnit = Boolean((activeVariant?.volumeMl || product.volumeMl) && !(activeVariant?.weightGrams || product.weightGrams));
  const estimatedSessions = isLiquidUnit
    ? Math.max(12, Math.round(selectedWeightPreset.grams * 18))
    : Math.max(3, Math.round(selectedWeightPreset.grams * 1.6));

  const batchCode = product.attributes?.batchNumber || product.sku;

  const productReviews = reviews.filter((r) => r.productId === product.id && r.status === 'approved');
  const related = products.filter((p) => p.id !== product.id && p.categoryId === product.categoryId).slice(0, 3);
  const recent = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => products.find((p) => p.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .slice(0, 3);

  const isWishlisted = wishlistIds.includes(product.id);

  const handleStockAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    if (!alertEmail.trim()) return;
    setAlertSaving(true);
    try {
      const now = new Date().toISOString();
      const id = `sa_${user.uid.slice(0, 8)}_${product.id}_${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const alertDoc: StockAlert = {
        id,
        userId: user.uid,
        productId: product.id,
        productSku: displaySku,
        email: alertEmail.trim(),
        ...(alertPhone.trim() ? { phone: alertPhone.trim() } : {}),
        status: 'active',
        createdAt: now,
      };
      await saveDocument('stock_alerts', id, alertDoc as unknown as Record<string, unknown>);
      setAlertSubmitted(true);
      showToast(
        lang === 'ar'
          ? 'تم تسجيل تنبيهك! سنبلغك فور توفر الحصاد الجديد.'
          : 'Alert registered! You will be notified when this harvest returns.',
        'success'
      );
    } finally {
      setAlertSaving(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await loginWithGoogle();
      return;
    }
    if (reviewComment.trim().length < 4) return;
    setSubmittingReview(true);
    try {
      const now = new Date().toISOString();
      const id = `rev_${Date.now()}`;
      const newReview: Review = {
        id,
        productId: product.id,
        userId: user.uid,
        authorName: user.displayName || 'ZAWAKI Patron',
        rating: reviewRating,
        comment: reviewComment.trim(),
        isVerifiedPurchase: false,
        isFeaturedTestimonial: false,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      await saveDocument('reviews', id, newReview as unknown as Record<string, unknown>);
      setReviewComment('');
      showToast(
        lang === 'ar'
          ? 'تم إرسال تقييمك للمراجعة وسيُنشر بعد الاعتماد.'
          : lang === 'id'
            ? 'Ulasan Anda telah dikirim untuk moderasi.'
            : 'Thank you. Your review has been submitted for moderation.',
        'success'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const specs: { label: string; value?: string }[] = [
    { label: t(lang, 'origin'), value: pickLocalized(product.attributes?.origin, lang) },
    { label: t(lang, 'oudVariety'), value: pickLocalized(product.attributes?.oudVariety, lang) },
    { label: t(lang, 'topNotes'), value: pickLocalized(product.attributes?.topNotes, lang) },
    { label: t(lang, 'middleNotes'), value: pickLocalized(product.attributes?.middleNotes, lang) },
    { label: t(lang, 'baseNotes'), value: pickLocalized(product.attributes?.baseNotes, lang) },
    { label: t(lang, 'concentration'), value: product.attributes?.concentration },
    { label: t(lang, 'batchNumber'), value: product.attributes?.batchNumber },
    { label: t(lang, 'usageInstructions'), value: pickLocalized(product.attributes?.usageInstructions, lang) },
    { label: t(lang, 'storageInstructions'), value: pickLocalized(product.attributes?.storageInstructions, lang) },
  ].filter((s) => Boolean(s.value));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 space-y-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#29221D]/65 dark:text-[#F6F1E7]/65">
        <Link to={`/${lang}`} className="hover:underline">{t(lang, 'navHome')}</Link>
        <span>/</span>
        <Link to={`/${lang}/shop`} className="hover:underline">{t(lang, 'navShop')}</Link>
        {category && (
          <>
            <span>/</span>
            <Link to={`/${lang}/shop?category=${category.id}`} className="hover:underline">
              {pickLocalized(category.translations, lang).name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#351A0C] dark:text-[#EBD6A4] font-medium truncate">{copy.name}</span>
      </nav>

      {/* Main Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
          <div className="relative aspect-[4/3] bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 overflow-hidden group">
            <img
              src={product.images[selectedImageIdx] || product.images[0]}
              alt={copy.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom image"
              className="absolute bottom-4 end-4 p-2.5 bg-[#FFFFFF]/90 dark:bg-[#1E1612]/90 text-[#351A0C] dark:text-[#EBD6A4] border border-[#603512]/20 hover:bg-[#603512] hover:text-[#FFFFFF] transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImageIdx(i)}
                  className={`w-20 h-20 border shrink-0 overflow-hidden ${
                    selectedImageIdx === i ? 'border-[#603512] border-2' : 'border-[#603512]/20 opacity-70'
                  }`}
                >
                  <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Batch Authenticity QR Certificate */}
          <div className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 dark:border-[#EBD6A4]/15 flex items-center gap-4">
            <BatchQrSvg value={`ZAWAKI-VERIFY:${batchCode}`} size={84} />
            <div className="space-y-1.5 text-xs min-w-0">
              <div className="inline-flex items-center gap-1.5 font-semibold text-[#603512] dark:text-[#EBD6A4]">
                <QrCode className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'شهادة تتبع التشغيلة QR' : 'QR Batch Authenticity Certificate'}</span>
              </div>
              <p className="font-mono opacity-80 truncate">{batchCode}</p>
              <Link
                to={`/${lang}/verify/${encodeURIComponent(batchCode)}`}
                className="inline-block underline text-[#603512] dark:text-[#EBD6A4] font-medium"
              >
                {lang === 'ar' ? 'افحص سجل الأصالة الكامل ←' : 'Verify Harvest Provenance →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Right Purchase Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 pb-6">
            <div className="flex items-center gap-2 text-xs text-[#603512] dark:text-[#EBD6A4]">
              <span>{category ? pickLocalized(category.translations, lang).name : product.brand}</span>
              <span>·</span>
              <span className="font-mono">{displaySku}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
              {copy.name}
            </h1>
            <p className="text-sm text-[#29221D]/75 dark:text-[#F6F1E7]/75 leading-relaxed">
              {copy.shortDescription}
            </p>
            <div className="pt-3 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#603512] dark:text-[#EBD6A4]">
                {formatMoney(displayPriceUSD, currency, settings.exchangeRates, lang)}
              </span>
              {previousPriceUSD && previousPriceUSD > displayPriceUSD && (
                <span className="text-sm line-through opacity-50">
                  {formatMoney(previousPriceUSD, currency, settings.exchangeRates, lang)}
                </span>
              )}
              <span className="text-xs ms-auto font-medium">
                {availableStock > 0 ? `${t(lang, 'inStock')} (${availableStock})` : t(lang, 'outOfStock')}
              </span>
            </div>
          </div>

          {/* Discovery Sample Kit Voucher Callout */}
          {product.isDiscoveryKit && (
            <div className="p-4 bg-[#351A0C] text-[#F6F1E7] border border-[#EBD6A4]/30 flex items-start gap-3 text-xs">
              <Sparkles className="w-4 h-4 text-[#EBD6A4] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-[#EBD6A4]">
                  {lang === 'ar'
                    ? 'قسيمة تعويضية مدمجة بقيمة 15 دولار — DISCOVER15'
                    : 'Includes $15 Full-Bottle Credit Voucher — DISCOVER15'}
                </p>
                <p className="opacity-85">
                  {lang === 'ar'
                    ? 'اختبر الروائح ثم استخدم الرمز DISCOVER15 عند شراء أي عبوة أو عود كامل لاحقاً.'
                    : 'Sample the collection first, then redeem DISCOVER15 on your next full-size harvest order.'}
                </p>
              </div>
            </div>
          )}

          {/* Variants */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#29221D]/70 dark:text-[#F6F1E7]/70">
                {lang === 'ar' ? 'الحجم / الوزن' : lang === 'id' ? 'Varian / Ukuran' : 'Select Edition / Size'}
              </label>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const selected = v.sku === selectedVariantSku;
                  return (
                    <button
                      key={v.sku}
                      type="button"
                      onClick={() => setSelectedVariantSku(v.sku)}
                      className={`px-4 py-2.5 text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-[#351A0C] text-[#EBD6A4] border-[#351A0C]'
                          : 'bg-[#FFFFFF] dark:bg-[#29221D] border-[#603512]/25 dark:border-[#EBD6A4]/25 hover:border-[#603512]'
                      }`}
                    >
                      <span>{pickLocalized(v.label, lang)}</span>
                      <span className="ms-2 font-mono opacity-80">
                        {formatMoney(v.priceUSD, currency, settings.exchangeRates, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Interactive Weight, Tola & Oqiya Calculator */}
          <div className="p-4 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 dark:border-[#EBD6A4]/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#603512] dark:text-[#EBD6A4]">
                <Scale className="w-4 h-4" />
                <span>{t(lang, 'weightCalculator')}</span>
              </div>
              <span className="text-[11px] font-mono opacity-65">1 Tola = 11.664g · 1 Oqiya = 30g</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {WEIGHT_UNITS.map((u) => {
                const active = calcUnitId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setCalcUnitId(u.id)}
                    className={`px-2 py-2 text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-[#351A0C] text-[#EBD6A4] border-[#351A0C]'
                        : 'border-[#603512]/20 hover:border-[#603512]'
                    }`}
                  >
                    {lang === 'ar' ? u.labelAr : lang === 'id' ? u.labelId : u.labelEn}
                  </button>
                );
              })}
            </div>
            <div className="pt-2 border-t border-[#603512]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="opacity-70">{lang === 'ar' ? 'القيمة التقديرية للوزن:' : 'Estimated Weight Value:'} </span>
                <strong className="font-mono text-[#603512] dark:text-[#EBD6A4]">
                  {formatMoney(calcEstimatedUSD, currency, settings.exchangeRates, lang)}
                </strong>
              </div>
              <span className="font-mono text-[11px] opacity-75">
                {lang === 'ar'
                  ? `≈ ${estimatedSessions} جلسة تبخير / استخدام`
                  : `≈ ${estimatedSessions} ember / wear sessions`}
              </span>
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#603512]/25 dark:border-[#EBD6A4]/25 bg-[#FFFFFF] dark:bg-[#29221D]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-3 hover:bg-[#603512]/10"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-mono tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(availableStock || 1, q + 1))}
                aria-label="Increase quantity"
                className="p-3 hover:bg-[#603512]/10"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => addToCart(product.id, selectedVariantSku, quantity)}
              className="flex-1 min-w-[160px] py-3 px-6 bg-[#603512] text-[#F6F1E7] text-sm font-semibold hover:bg-[#351A0C] disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t(lang, 'addToCart')}</span>
            </button>

            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => {
                addToCart(product.id, selectedVariantSku, quantity);
                navigate(`/${lang}/checkout`);
              }}
              className="py-3 px-6 bg-[#351A0C] text-[#EBD6A4] text-sm font-semibold hover:bg-[#29221D] disabled:opacity-40 transition-colors"
            >
              {t(lang, 'buyNow')}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={t(lang, 'wishlist')}
              className="p-3 border border-[#603512]/25 dark:border-[#EBD6A4]/25 hover:bg-[#603512] hover:text-[#FFFFFF] transition-colors"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-[#603512] dark:text-[#EBD6A4]' : ''}`} />
            </button>
          </div>

          {/* Back-in-Stock / Rare Harvest Alert Widget */}
          {(availableStock <= 0 || alertOpen) ? (
            <form
              onSubmit={handleStockAlertSubmit}
              className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/25 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[#603512] dark:text-[#EBD6A4]">
                  <BellRing className="w-4 h-4" />
                  <span>{t(lang, 'notifyBackInStock')}</span>
                </div>
                {availableStock > 0 && (
                  <button type="button" onClick={() => setAlertOpen(false)} className="opacity-60 hover:opacity-100">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {alertSubmitted ? (
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-medium py-1">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تم تفعيل تنبيه التوفر لهذا الصنف.' : 'You are subscribed to harvest restock alerts.'}</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="email"
                    required
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="Email"
                    className="p-2.5 border border-[#603512]/20 bg-transparent focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={alertPhone}
                    onChange={(e) => setAlertPhone(e.target.value)}
                    placeholder={lang === 'ar' ? 'رقم الواتساب (اختياري)' : 'WhatsApp (optional)'}
                    className="p-2.5 border border-[#603512]/20 bg-transparent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={alertSaving}
                    className="py-2.5 px-4 bg-[#351A0C] text-[#EBD6A4] font-semibold hover:bg-[#603512]"
                  >
                    {user ? (lang === 'ar' ? 'تفعيل التنبيه' : 'Notify Me') : t(lang, 'signInGoogle')}
                  </button>
                </div>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAlertOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#603512] dark:text-[#EBD6A4] hover:underline"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تنبيهي عند وصول دفعة حصاد جديدة من هذا النوع' : 'Alert me when next seasonal harvest arrives'}</span>
            </button>
          )}

          {/* Full Description */}
          <div className="pt-4 border-t border-[#603512]/12 dark:border-[#EBD6A4]/12 space-y-2">
            <h2 className="text-base font-semibold">{lang === 'ar' ? 'الوصف الكامل' : lang === 'id' ? 'Deskripsi Lengkap' : 'Olfactory Narrative'}</h2>
            <p className="text-sm text-[#29221D]/80 dark:text-[#F6F1E7]/80 leading-relaxed whitespace-pre-line">
              {copy.fullDescription}
            </p>
          </div>

          {/* Fragrance Specifications Table */}
          {specs.length > 0 && (
            <div className="pt-4 border-t border-[#603512]/12 dark:border-[#EBD6A4]/12 space-y-3">
              <h2 className="text-base font-semibold">{t(lang, 'specifications')}</h2>
              <dl className="divide-y divide-[#603512]/10 dark:divide-[#EBD6A4]/10 border border-[#603512]/12 dark:border-[#EBD6A4]/12 bg-[#FFFFFF] dark:bg-[#29221D]">
                {specs.map((s) => (
                  <div key={s.label} className="px-4 py-3 grid grid-cols-3 gap-4 text-xs">
                    <dt className="font-medium text-[#29221D]/65 dark:text-[#F6F1E7]/65">{s.label}</dt>
                    <dd className="col-span-2 font-medium">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Shipping & Provenance Guarantees */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 border border-[#603512]/12 dark:border-[#EBD6A4]/15 bg-[#FFFFFF]/70 dark:bg-[#29221D] flex items-start gap-3">
              <Truck className="w-4 h-4 text-[#603512] dark:text-[#EBD6A4] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold">{t(lang, 'shippingInfo')}</p>
                <p className="opacity-70">
                  {lang === 'ar'
                    ? 'شحن مؤمّن ومغلف حرارياً لليمن ودول الخليج خلال 24 ساعة.'
                    : lang === 'id'
                      ? 'Pengiriman berasuransi dalam 24 jam setelah verifikasi.'
                      : 'Climate-protected Yemen & GCC dispatch within 24 hours.'}
                </p>
              </div>
            </div>
            <div className="p-4 border border-[#603512]/12 dark:border-[#EBD6A4]/15 bg-[#FFFFFF]/70 dark:bg-[#29221D] flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#603512] dark:text-[#EBD6A4] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold">
                  {lang === 'ar' ? 'ضمان أصالة المري' : lang === 'id' ? 'Jaminan Keaslian Al Marri' : 'Al Marri Provenance'}
                </p>
                <p className="opacity-70">
                  {lang === 'ar'
                    ? 'مضمون النقاء 100% وفق معايير مؤسسة المري لتجارة العود.'
                    : lang === 'id'
                      ? 'Kemurnian 100% terjamin oleh Al Marri Oud Trading.'
                      : '100% verified purity guaranteed by Al Marri Oud Trading.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Moderation Submission */}
      <section className="pt-10 border-t border-[#603512]/15 dark:border-[#EBD6A4]/15 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-2xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
            {t(lang, 'reviews')} ({productReviews.length})
          </h2>
          {productReviews.length === 0 ? (
            <p className="text-sm opacity-65">
              {lang === 'ar'
                ? 'لا توجد تقييمات منشورة لهذا المنتج بعد.'
                : lang === 'id'
                  ? 'Belum ada ulasan yang dipublikasikan untuk produk ini.'
                  : 'No approved reviews published for this creation yet.'}
            </p>
          ) : (
            <div className="space-y-4">
              {productReviews.map((r) => (
                <div
                  key={r.id}
                  className="p-5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{r.authorName}</span>
                    <span className="text-xs opacity-60">{formatDateLocalized(r.createdAt, lang)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[#603512] dark:text-[#EBD6A4]">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm opacity-85 leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 dark:border-[#EBD6A4]/15 space-y-4"
          >
            <h3 className="text-lg font-display font-semibold">{t(lang, 'writeReview')}</h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className={`p-1 ${star <= reviewRating ? 'text-[#603512] dark:text-[#EBD6A4]' : 'opacity-30'}`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'شاركنا تجربتك مع هذا العطر أو العود...'
                  : lang === 'id'
                    ? 'Bagikan pengalaman Anda dengan produk ini...'
                    : 'Share your impression of longevity, sillage, and craft...'
              }
              className="w-full p-3 bg-[#F6F1E7]/50 dark:bg-[#1E1612] border border-[#603512]/20 text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 bg-[#603512] text-[#F6F1E7] text-sm font-medium hover:bg-[#351A0C] disabled:opacity-50"
            >
              {user ? t(lang, 'writeReview') : t(lang, 'signInGoogle')}
            </button>
          </form>
        </div>
      </section>

      {/* Related & Recently Viewed */}
      {related.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#603512]/12">
          <h2 className="text-2xl font-display font-semibold">{t(lang, 'relatedProducts')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#603512]/12">
          <h2 className="text-2xl font-display font-semibold">{t(lang, 'recentlyViewed')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recent.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-6 end-6 p-2 bg-white/10 text-white hover:bg-white/25"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={product.images[selectedImageIdx] || product.images[0]}
            alt={copy.name}
            referrerPolicy="no-referrer"
            className="max-w-4xl max-h-[85vh] object-contain"
          />
        </div>
      )}
    </div>
  );
};
