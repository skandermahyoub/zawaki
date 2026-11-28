import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Share2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { formatDateLocalized } from '../../utils/formatting';
import { ProductCard } from '../../components/storefront/ProductCard';

export const JournalPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { lang, showToast } = useApp();
  const { articles, products } = useStoreData();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');

  const categories = useMemo(
    () => Array.from(new Set(articles.map((a) => a.category))),
    [articles]
  );

  // Article Detail View
  if (slug) {
    const article = articles.find((a) => a.slug === slug || a.id === slug);
    if (!article) {
      return (
        <div className="max-w-3xl mx-auto py-24 px-6 text-center space-y-4">
          <p className="text-sm">{t(lang, 'noResults')}</p>
          <Link to={`/${lang}/journal`} className="inline-block px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs">
            {t(lang, 'navJournal')}
          </Link>
        </div>
      );
    }

    const copy = pickLocalized(article.translations, lang);
    const related = products.filter((p) => article.relatedProductIds?.includes(p.id));

    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <Link
          to={`/${lang}/journal`}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#603512] dark:text-[#EBD6A4] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>{t(lang, 'navJournal')}</span>
        </Link>

        <header className="space-y-4">
          <div className="flex items-center gap-2 text-xs opacity-65">
            <span>{article.category}</span>
            <span>·</span>
            <span>{formatDateLocalized(article.publishedAt, lang)}</span>
            <span>·</span>
            <span>{article.authorName}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4] leading-tight">
            {copy.title}
          </h1>
          <p className="text-base opacity-80 leading-relaxed">{copy.excerpt}</p>
        </header>

        {article.featuredImage && (
          <img
            src={article.featuredImage}
            alt={copy.title}
            referrerPolicy="no-referrer"
            className="w-full aspect-[16/9] object-cover"
          />
        )}

        <div className="text-base leading-loose text-[#29221D]/90 dark:text-[#F6F1E7]/90 whitespace-pre-line border-b border-[#603512]/15 pb-10">
          {copy.body}
        </div>

        <div className="flex items-center justify-between">
          <div className="text-xs opacity-65">{article.tags.join(' · ')}</div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              showToast(lang === 'ar' ? 'تم نسخ رابط المقال' : 'Article link copied', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#603512]/25 text-xs hover:bg-[#603512] hover:text-[#F6F1E7]"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'مشاركة' : lang === 'id' ? 'Bagikan' : 'Share'}</span>
          </button>
        </div>

        {related.length > 0 && (
          <section className="pt-8 space-y-6">
            <h2 className="text-2xl font-display font-semibold">{t(lang, 'relatedProducts')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </article>
    );
  }

  // Journal Listing View
  const filtered = articles.filter((a) => {
    if (selectedCategory !== 'all' && a.category !== selectedCategory) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const c = pickLocalized(a.translations, lang);
      return c.title.toLowerCase().includes(q) || c.excerpt.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-10">
      <div className="border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 pb-8 space-y-3">
        <p className="text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">ZAWAKI Editorial</p>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navJournal')}
        </h1>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs border ${
              selectedCategory === 'all' ? 'bg-[#603512] text-[#F6F1E7] border-[#603512]' : 'border-[#603512]/25'
            }`}
          >
            {lang === 'ar' ? 'الكل' : lang === 'id' ? 'Semua' : 'All'}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs border ${
                selectedCategory === cat ? 'bg-[#603512] text-[#F6F1E7] border-[#603512]' : 'border-[#603512]/25'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث في المجلة...' : 'Search journal...'}
            className="w-full ps-9 pe-3 py-2 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((art) => {
          const copy = pickLocalized(art.translations, lang);
          return (
            <Link
              key={art.id}
              to={`/${lang}/journal/${art.slug}`}
              className="group bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 overflow-hidden flex flex-col"
            >
              {art.featuredImage && (
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={art.featuredImage}
                    alt={copy.title}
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
                  <h2 className="text-xl font-display font-semibold group-hover:text-[#603512] dark:group-hover:text-[#EBD6A4]">
                    {copy.title}
                  </h2>
                  <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">{copy.excerpt}</p>
                </div>
                <span className="text-xs font-medium text-[#603512] dark:text-[#EBD6A4]">{art.authorName}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
