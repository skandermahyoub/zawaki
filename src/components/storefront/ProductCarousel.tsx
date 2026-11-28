import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { t } from '../../localization/translations';
import { Product } from '../../types';
import { ProductCard } from './ProductCard';

interface ProductCarouselProps {
  title: string;
  subtitle?: string;
  products: Product[];
  ctaLabel?: string;
  ctaLink?: string;
}

export const ProductCarousel: React.FC<ProductCarouselProps> = ({
  title,
  subtitle,
  products,
  ctaLabel,
  ctaLink = '/shop',
}) => {
  const { lang } = useApp();
  const trackRef = useRef<HTMLDivElement>(null);

  if (products.length === 0) return null;

  const scrollTrack = (dir: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(300, el.clientWidth * 0.75);
    const delta = dir === 'next' ? step : -step;
    el.scrollBy({ left: lang === 'ar' ? -delta : delta, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-[#29221D]/70 dark:text-[#F6F1E7]/70 max-w-2xl">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack('prev')}
              aria-label="Scroll previous"
              className="p-2 border border-[#603512]/25 dark:border-[#EBD6A4]/25 hover:bg-[#603512] hover:text-[#F6F1E7] transition-colors"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('next')}
              aria-label="Scroll next"
              className="p-2 border border-[#603512]/25 dark:border-[#EBD6A4]/25 hover:bg-[#603512] hover:text-[#F6F1E7] transition-colors"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
          <Link
            to={`/${lang}${ctaLink}`}
            className="text-xs font-semibold uppercase tracking-wider text-[#603512] dark:text-[#EBD6A4] border-b border-[#603512]/40 dark:border-[#EBD6A4]/40 pb-0.5 hover:opacity-75 whitespace-nowrap"
          >
            {ctaLabel || t(lang, 'viewAllProducts')}
          </Link>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-3 scroll-smooth"
        style={{ scrollbarWidth: 'thin' }}
      >
        {products.map((product) => (
          <div key={product.id} className="w-[280px] sm:w-[320px] shrink-0 snap-start">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  );
};
