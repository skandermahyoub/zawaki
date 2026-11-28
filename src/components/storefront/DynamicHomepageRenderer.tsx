import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { HomepageModule, Product } from '../../types';
import { formatDateLocalized } from '../../utils/formatting';
import { AnnouncementMarquee } from './AnnouncementMarquee';
import { HeroSlider } from './HeroSlider';
import { ProductCarousel } from './ProductCarousel';

interface DynamicHomepageRendererProps {
  modulesOverride?: HomepageModule[];
}

export const DynamicHomepageRenderer: React.FC<DynamicHomepageRendererProps> = ({ modulesOverride }) => {
  const { lang, recentlyViewedIds, showToast } = useApp();
  const { modules: storeModules, categories, collections, products, articles, reviews } = useStoreData();
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const modules = (modulesOverride ?? storeModules)
    .filter((m) => m.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const bgClasses = (tone: HomepageModule['style']['backgroundTone']) => {
    switch (tone) {
      case 'deep_oud':
        return 'bg-[#351A0C] text-[#F6F1E7]';
      case 'oud_brown':
        return 'bg-[#603512] text-[#F6F1E7]';
      case 'charcoal':
        return 'bg-[#29221D] text-[#F6F1E7]';
      case 'white':
        return 'bg-[#FFFFFF] dark:bg-[#1E1612] text-[#29221D] dark:text-[#F6F1E7]';
      default:
        return 'bg-[#F6F1E7] dark:bg-[#241B16] text-[#29221D] dark:text-[#F6F1E7]';
    }
  };

  const spacingClasses = (sp: HomepageModule['style']['spacing']) => {
    if (sp === 'compact') return 'py-10';
    if (sp === 'generous') return 'py-20 lg:py-24';
    return 'py-14 lg:py-18';
  };

  const selectProductsForModule = (mod: HomepageModule): Product[] => {
    const limit = mod.config.limit || 6;
    if (mod.config.productIds && mod.config.productIds.length > 0) {
      return products.filter((p) => mod.config.productIds!.includes(p.id)).slice(0, limit);
    }
    if (mod.config.categoryId) {
      return products.filter((p) => p.categoryId === mod.config.categoryId).slice(0, limit);
    }
    if (mod.type === 'best_sellers') return products.filter((p) => p.isBestSeller).slice(0, limit);
    if (mod.type === 'new_arrivals') return products.filter((p) => p.isNewArrival).slice(0, limit);
    if (mod.type === 'featured_offers') {
      return products.filter((p) => p.previousPriceUSD && p.previousPriceUSD > p.priceUSD).slice(0, limit);
    }
    if (mod.type === 'recently_viewed') {
      return recentlyViewedIds
        .map((id) => products.find((p) => p.id === id))
        .filter((x): x is Product => Boolean(x))
        .slice(0, limit);
    }
    return products.filter((p) => p.isFeatured).slice(0, limit);
  };

  return (
    <div>
      {modules.map((mod) => {
        const copy = pickLocalized(mod.translations, lang);

        if (mod.type === 'hero_slider') {
          return <HeroSlider key={mod.id} />;
        }
        if (mod.type === 'text_marquee') {
          return <AnnouncementMarquee key={mod.id} />;
        }

        const wrapClass = `${bgClasses(mod.style.backgroundTone)} ${spacingClasses(mod.style.spacing)} ${
          mod.config.hideOnMobile ? 'hidden md:block' : ''
        }`;

        // Category Grid
        if (mod.type === 'category_grid') {
          const cats = categories.slice(0, mod.config.limit || 6);
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                      {copy.title}
                    </h2>
                    {copy.subtitle && <p className="text-sm opacity-75">{copy.subtitle}</p>}
                  </div>
                  <Link
                    to={`/${lang}/shop`}
                    className="text-xs font-semibold uppercase tracking-wider text-[#603512] dark:text-[#EBD6A4] border-b border-current pb-0.5 whitespace-nowrap"
                  >
                    {copy.ctaLabel || t(lang, 'viewAllProducts')}
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
                  {cats.map((cat) => {
                    const cCopy = pickLocalized(cat.translations, lang);
                    return (
                      <Link
                        key={cat.id}
                        to={`/${lang}/shop?category=${cat.id}`}
                        className="group bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-[#F6F1E7] overflow-hidden">
                          {cat.imageUrl && (
                            <img
                              src={cat.imageUrl}
                              alt={cCopy.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          )}
                        </div>
                        <div className="p-3.5 text-center">
                          <h3 className="text-sm font-semibold text-[#351A0C] dark:text-[#EBD6A4] group-hover:text-[#603512] transition-colors">
                            {cCopy.name}
                          </h3>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        // Product Carousels
        if (
          ['luxury_selection', 'best_sellers', 'new_arrivals', 'featured_offers', 'recently_viewed', 'gifts_occasions'].includes(
            mod.type
          )
        ) {
          const items = selectProductsForModule(mod);
          if (items.length === 0) return null;
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
                <ProductCarousel
                  title={copy.title}
                  subtitle={copy.subtitle}
                  products={items}
                  ctaLabel={copy.ctaLabel}
                  ctaLink={mod.config.ctaLink || '/shop'}
                />
              </div>
            </section>
          );
        }

        // Collections Gallery
        if (mod.type === 'collections_gallery') {
          const cols = collections.slice(0, mod.config.limit || 3);
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                      {copy.title}
                    </h2>
                    {copy.subtitle && <p className="text-sm opacity-75">{copy.subtitle}</p>}
                  </div>
                  <Link
                    to={`/${lang}/collections`}
                    className="text-xs font-semibold uppercase tracking-wider text-[#603512] dark:text-[#EBD6A4] border-b border-current pb-0.5"
                  >
                    {copy.ctaLabel || t(lang, 'navCollections')}
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {cols.map((col) => {
                    const cCopy = pickLocalized(col.translations, lang);
                    return (
                      <Link
                        key={col.id}
                        to={`/${lang}/shop?collection=${col.id}`}
                        className="group relative aspect-[4/3] overflow-hidden bg-[#351A0C] text-[#F6F1E7] flex items-end"
                      >
                        {col.heroImage && (
                          <img
                            src={col.heroImage}
                            alt={cCopy.name}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1A0D06]/90 via-[#351A0C]/40 to-transparent" />
                        <div className="relative z-10 p-6 space-y-1.5">
                          <p className="text-xs text-[#EBD6A4]">{cCopy.subtitle}</p>
                          <h3 className="text-2xl font-display font-semibold">{cCopy.name}</h3>
                          <p className="text-xs text-[#F6F1E7]/80 line-clamp-2">{cCopy.description}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        // Brand Heritage / Fragrance Story / Promo Banner / Discover
        if (['brand_heritage', 'fragrance_story', 'discover_zawaki', 'promo_banner', 'video_storytelling'].includes(mod.type)) {
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                  {copy.subtitle && (
                    <p className="text-xs uppercase tracking-widest text-[#EBD6A4] font-medium">
                      {copy.subtitle}
                    </p>
                  )}
                  <h2 className="text-3xl sm:text-4xl font-display font-semibold leading-tight">
                    {copy.title}
                  </h2>
                  {copy.description && (
                    <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-xl">
                      {copy.description}
                    </p>
                  )}
                  {copy.ctaLabel && (
                    <div className="pt-2">
                      <Link
                        to={`/${lang}${mod.config.ctaLink || '/about'}`}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-[#EBD6A4] text-[#351A0C] text-sm font-semibold hover:bg-[#FFFFFF] transition-colors"
                      >
                        <span>{copy.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                      </Link>
                    </div>
                  )}
                </div>
                <div className="lg:col-span-6 min-h-[320px]">
                  <img
                    src={mod.config.imageUrl || '/src/assets/images/hero_oud_sanctuary_1795831258749.jpg'}
                    alt={copy.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </section>
          );
        }

        // Why ZAWAKI
        if (mod.type === 'why_zawaki') {
          const pillars =
            lang === 'ar'
              ? [
                  { num: '01', title: 'مصدر مباشر من إندونيسيا', desc: 'شراكات مباشرة مع غابات كاليمانتان وبابوا وسومطرة لضمان نقاء الأخشاب.' },
                  { num: '02', title: 'حرفية التوليف اليمني', desc: 'وصفات عريقة في إعداد البخور والأدهان المعتقة بأيدي خبراء آل المري.' },
                  { num: '03', title: 'تحقق مخبري ورقم تشغيلة', desc: 'كل منتج يحمل رقم تشغيلة وتاريخ تعتيق ومواصفات موثقة دون أي ادعاء.' },
                  { num: '04', title: 'شحن دولي محفوظ الحرارة', desc: 'تغليف يحمي الزيوت العطرية والأخشاب حتى تصل بنفس الجودّة الأصلية.' },
                ]
              : lang === 'id'
                ? [
                    { num: '01', title: 'Sumber Langsung Nusantara', desc: 'Kemitraan langsung dengan perajin gaharu di Kalimantan, Papua, dan Sumatra.' },
                    { num: '02', title: 'Keahlian Peracikan Yaman', desc: 'Resep bukhur warisan dan penyulingan tradisional di bawah pengawasan Al Marri.' },
                    { num: '03', title: 'Nomor Batch Terverifikasi', desc: 'Setiap produk tercatat dengan nomor batch, asal, dan profil aroma yang transparan.' },
                    { num: '04', title: 'Pengiriman Terjaga Suhu', desc: 'Kemasan pelindung khusus untuk menjaga kemurnian minyak dan kayu gaharu.' },
                  ]
                : [
                    { num: '01', title: 'Direct Indonesian Provenance', desc: 'Field-direct partnerships across Kalimantan, Papua, and Sumatra forests.' },
                    { num: '02', title: 'Yemeni Blending Craft', desc: 'Centuries-old Hadrami incense mastery guarded by Al Marri Oud Trading.' },
                    { num: '03', title: 'Batch Traceability', desc: 'Every creation carries an authentic batch number and verified distillation record.' },
                    { num: '04', title: 'Climate-Insured Dispatch', desc: 'Protected transit preserving delicate oud oils and resinous woods worldwide.' },
                  ];

          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                    {copy.title}
                  </h2>
                  {copy.subtitle && <p className="text-sm opacity-75">{copy.subtitle}</p>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {pillars.map((p) => (
                    <div
                      key={p.num}
                      className="p-6 bg-[#F6F1E7]/55 dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-3"
                    >
                      <span className="font-mono text-xs text-[#603512] dark:text-[#EBD6A4]">{p.num}.</span>
                      <h3 className="text-lg font-semibold">{p.title}</h3>
                      <p className="text-xs opacity-75 leading-relaxed">{p.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // Testimonials & Approved Reviews
        if (mod.type === 'testimonials' || mod.type === 'customer_reviews') {
          const approved = reviews.filter((r) => r.status === 'approved').slice(0, mod.config.limit || 3);
          if (approved.length === 0) return null;
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                    {copy.title}
                  </h2>
                  {copy.subtitle && <p className="text-sm opacity-75">{copy.subtitle}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {approved.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-1 text-[#603512] dark:text-[#EBD6A4]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-sm leading-relaxed opacity-85">"{rev.comment}"</p>
                      </div>
                      <div className="pt-4 border-t border-[#603512]/10 dark:border-[#EBD6A4]/10 text-xs">
                        <p className="font-semibold">{rev.authorName}</p>
                        {rev.authorRole && <p className="opacity-65">{rev.authorRole}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        // Journal Preview
        if (mod.type === 'journal_preview') {
          const list = articles.slice(0, mod.config.limit || 3);
          if (list.length === 0) return null;
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                      {copy.title}
                    </h2>
                    {copy.subtitle && <p className="text-sm opacity-75">{copy.subtitle}</p>}
                  </div>
                  <Link
                    to={`/${lang}/journal`}
                    className="text-xs font-semibold uppercase tracking-wider text-[#603512] dark:text-[#EBD6A4] border-b border-current pb-0.5"
                  >
                    {copy.ctaLabel || t(lang, 'navJournal')}
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {list.map((art) => {
                    const aCopy = pickLocalized(art.translations, lang);
                    return (
                      <Link
                        key={art.id}
                        to={`/${lang}/journal/${art.slug}`}
                        className="group bg-[#F6F1E7]/50 dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 overflow-hidden flex flex-col"
                      >
                        {art.featuredImage && (
                          <div className="aspect-[4/3] overflow-hidden">
                            <img
                              src={art.featuredImage}
                              alt={aCopy.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          </div>
                        )}
                        <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs opacity-60">
                              <span>{art.category}</span>
                              <span>·</span>
                              <span>{formatDateLocalized(art.publishedAt, lang)}</span>
                            </div>
                            <h3 className="text-lg font-display font-semibold group-hover:text-[#603512] dark:group-hover:text-[#EBD6A4] transition-colors">
                              {aCopy.title}
                            </h3>
                            <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">{aCopy.excerpt}</p>
                          </div>
                          <span className="text-xs font-medium text-[#603512] dark:text-[#EBD6A4]">
                            {art.authorName}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        }

        // Newsletter Module
        if (mod.type === 'newsletter') {
          return (
            <section key={mod.id} className={wrapClass}>
              <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
                <h2 className="text-3xl font-display font-semibold text-[#EBD6A4]">{copy.title}</h2>
                {copy.subtitle && <p className="text-sm opacity-85">{copy.subtitle}</p>}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newsletterEmail.includes('@')) return;
                    setNewsletterEmail('');
                    showToast(
                      lang === 'ar' ? 'تم الاشتراك بنجاح' : lang === 'id' ? 'Berhasil berlangganan' : 'Subscribed successfully',
                      'success'
                    );
                  }}
                  className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="flex-1 px-4 py-3 bg-[#29221D] border border-[#EBD6A4]/30 text-sm text-[#F6F1E7] placeholder:text-[#F6F1E7]/45 focus:outline-none focus:border-[#EBD6A4]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#EBD6A4] text-[#351A0C] text-sm font-semibold hover:bg-[#FFFFFF] transition-colors shrink-0"
                  >
                    {t(lang, 'subscribe')}
                  </button>
                </form>
              </div>
            </section>
          );
        }

        // Rich Text / Community / Fallback custom section
        return (
          <section key={mod.id} className={wrapClass}>
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-display font-semibold">{copy.title}</h2>
              {copy.subtitle && <p className="text-sm opacity-75">{copy.subtitle}</p>}
              {copy.description && <p className="text-sm opacity-85 max-w-3xl leading-relaxed">{copy.description}</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
};
