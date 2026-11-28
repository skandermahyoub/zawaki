import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { ProductCard } from '../../components/storefront/ProductCard';

export const ShopPage: React.FC = () => {
  const { lang } = useApp();
  const { products, categories, collections } = useStoreData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryText, setQueryText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedCollection, setSelectedCollection] = useState(searchParams.get('collection') || 'all');
  const [filterTag, setFilterTag] = useState(searchParams.get('filter') || 'all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [page, setPage] = useState(1);
  const pageSize = 9;

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedCollection(searchParams.get('collection') || 'all');
    setFilterTag(searchParams.get('filter') || 'all');
    setPage(1);
  }, [searchParams]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.categoryId === selectedCategory);
    }
    if (selectedCollection !== 'all') {
      list = list.filter((p) => p.collectionIds?.includes(selectedCollection));
    }
    if (filterTag === 'bestsellers') {
      list = list.filter((p) => p.isBestSeller);
    } else if (filterTag === 'new') {
      list = list.filter((p) => p.isNewArrival);
    } else if (filterTag === 'offers') {
      list = list.filter((p) => p.previousPriceUSD && p.previousPriceUSD > p.priceUSD);
    }
    if (queryText.trim()) {
      const q = queryText.trim().toLowerCase();
      list = list.filter((p) =>
        [
          p.sku,
          p.translations.ar.name,
          p.translations.en.name,
          p.translations.id.name,
          p.translations.ar.shortDescription,
          p.translations.en.shortDescription,
          p.translations.id.shortDescription,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }
    if (sortBy === 'price_asc') list.sort((a, b) => a.priceUSD - b.priceUSD);
    else if (sortBy === 'price_desc') list.sort((a, b) => b.priceUSD - a.priceUSD);
    else list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    return list;
  }, [products, selectedCategory, selectedCollection, filterTag, queryText, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const updateCategoryParam = (catId: string) => {
    setSelectedCategory(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-10">
      <div className="border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 pb-8 space-y-3">
        <p className="text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">
          ZAWAKI · Al Marri Oud Trading
        </p>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navShop')}
        </h1>
        <p className="text-sm text-[#29221D]/70 dark:text-[#F6F1E7]/70 max-w-2xl">
          {lang === 'ar'
            ? 'تصفح مجموعتنا الكاملة من العود الإندونيسي الطبيعي، أدهان العود المعتقة، البخور اليمني الفاخر، والعطور.'
            : lang === 'id'
              ? 'Jelajahi koleksi lengkap gaharu alami Indonesia, minyak gaharu tua, bukhur Yaman, dan parfum eksklusif.'
              : 'Explore our curated archive of natural Indonesian agarwood, aged oud attars, Yemeni bakhoor, and fine perfumery.'}
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 text-[#603512]/60 dark:text-[#EBD6A4]/60" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              setPage(1);
            }}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full ps-10 pe-4 py-2.5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 dark:border-[#EBD6A4]/20 text-sm focus:outline-none focus:border-[#603512]"
          />
        </div>

        <div className="lg:col-span-8 flex flex-wrap items-center gap-3 justify-start lg:justify-end">
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => updateCategoryParam(e.target.value)}
            className="px-3 py-2.5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 dark:border-[#EBD6A4]/20 text-xs font-medium focus:outline-none"
          >
            <option value="all">
              {lang === 'ar' ? 'جميع التصنيفات' : lang === 'id' ? 'Semua Kategori' : 'All Categories'}
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {pickLocalized(c.translations, lang).name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by collection"
            value={selectedCollection}
            onChange={(e) => {
              setSelectedCollection(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 dark:border-[#EBD6A4]/20 text-xs font-medium focus:outline-none"
          >
            <option value="all">
              {lang === 'ar' ? 'جميع المجموعات' : lang === 'id' ? 'Semua Koleksi' : 'All Collections'}
            </option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {pickLocalized(c.translations, lang).name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter preset"
            value={filterTag}
            onChange={(e) => {
              setFilterTag(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 dark:border-[#EBD6A4]/20 text-xs font-medium focus:outline-none"
          >
            <option value="all">{lang === 'ar' ? 'كل الإصدارات' : lang === 'id' ? 'Semua Produk' : 'All Releases'}</option>
            <option value="bestsellers">{lang === 'ar' ? 'الأكثر مبيعاً' : lang === 'id' ? 'Terlaris' : 'Best Sellers'}</option>
            <option value="new">{lang === 'ar' ? 'وصل حديثاً' : lang === 'id' ? 'Terbaru' : 'New Arrivals'}</option>
            <option value="offers">{lang === 'ar' ? 'العروض المميزة' : lang === 'id' ? 'Penawaran Khusus' : 'Special Offers'}</option>
          </select>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
            className="px-3 py-2.5 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 dark:border-[#EBD6A4]/20 text-xs font-medium focus:outline-none"
          >
            <option value="featured">{lang === 'ar' ? 'المميزة أولاً' : lang === 'id' ? 'Unggulan' : 'Featured'}</option>
            <option value="price_asc">{lang === 'ar' ? 'السعر: من الأقل' : lang === 'id' ? 'Harga: Terendah' : 'Price: Low to High'}</option>
            <option value="price_desc">{lang === 'ar' ? 'السعر: من الأعلى' : lang === 'id' ? 'Harga: Tertinggi' : 'Price: High to Low'}</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {paginated.length === 0 ? (
        <div className="py-20 text-center bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 space-y-4">
          <p className="text-sm opacity-75">{t(lang, 'noResults')}</p>
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              setSelectedCategory('all');
              setSelectedCollection('all');
              setFilterTag('all');
              setSearchParams({});
            }}
            className="px-5 py-2 bg-[#603512] text-[#F6F1E7] text-xs font-medium"
          >
            {lang === 'ar' ? 'إعادة ضبط الفلاتر' : lang === 'id' ? 'Reset Filter' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {paginated.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPage(idx + 1)}
              className={`w-9 h-9 text-xs font-mono border ${
                page === idx + 1
                  ? 'bg-[#603512] text-[#F6F1E7] border-[#603512]'
                  : 'border-[#603512]/25 hover:bg-[#603512]/10'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
