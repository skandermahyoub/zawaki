import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { Product } from '../../types';
import { formatMoney } from '../../utils/formatting';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { lang, currency, addToCart, wishlistIds, toggleWishlist } = useApp();
  const { settings, categories } = useStoreData();
  const [imgFailed, setImgFailed] = useState(false);

  const content = pickLocalized(product.translations, lang);
  const category = categories.find((c) => c.id === product.categoryId);
  const categoryName = category ? pickLocalized(category.translations, lang).name : product.brand;
  const available = Math.max(0, product.stockQty - product.reservedQty);
  const isWishlisted = wishlistIds.includes(product.id);
  const defaultVariant = product.variants?.[0];

  const statusTag =
    available <= 0
      ? t(lang, 'outOfStock')
      : product.isBestSeller
        ? lang === 'ar'
          ? 'الأكثر طلباً'
          : lang === 'id'
            ? 'Terlaris'
            : 'House Favorite'
        : product.isNewArrival
          ? lang === 'ar'
            ? 'إصدار جديد'
            : lang === 'id'
              ? 'Baru'
              : 'New Arrival'
          : null;

  return (
    <article className="group bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] bg-[#F6F1E7] dark:bg-[#1E1612] overflow-hidden">
        <Link to={`/${lang}/products/${product.slug}`} className="block w-full h-full">
          {!imgFailed && product.images?.[0] ? (
            <img
              src={product.images[0]}
              alt={content.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F6F1E7] to-[#EBD6A4]/40 dark:from-[#351A0C] dark:to-[#29221D]">
              <span className="font-display text-xl text-[#603512] dark:text-[#EBD6A4]">{content.name}</span>
              <span className="text-xs text-[#29221D]/60 dark:text-[#F6F1E7]/60 mt-1">{product.sku}</span>
            </div>
          )}
        </Link>

        {statusTag && (
          <span className="absolute top-3 start-3 px-2.5 py-1 text-[11px] font-medium tracking-wide bg-[#F6F1E7]/95 dark:bg-[#1E1612]/90 text-[#351A0C] dark:text-[#EBD6A4]">
            {statusTag}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={t(lang, 'wishlist')}
          className="absolute top-3 end-3 p-2 bg-[#FFFFFF]/90 dark:bg-[#1E1612]/90 text-[#351A0C] dark:text-[#EBD6A4] hover:bg-[#603512] hover:text-[#FFFFFF] transition-colors"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#29221D]/60 dark:text-[#F6F1E7]/60">
            <span className="truncate">{categoryName}</span>
            {product.attributes?.origin && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{pickLocalized(product.attributes.origin, lang)}</span>
              </>
            )}
          </div>
          <Link to={`/${lang}/products/${product.slug}`} className="block">
            <h3 className="text-base font-semibold text-[#29221D] dark:text-[#F6F1E7] group-hover:text-[#603512] dark:group-hover:text-[#EBD6A4] transition-colors line-clamp-1">
              {content.name}
            </h3>
          </Link>
          <p className="text-xs text-[#29221D]/70 dark:text-[#F6F1E7]/70 line-clamp-2 leading-relaxed">
            {content.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-[#603512]/10 dark:border-[#EBD6A4]/10 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-sm font-semibold text-[#603512] dark:text-[#EBD6A4]">
              {formatMoney(product.priceUSD, currency, settings.exchangeRates, lang)}
            </span>
            {product.previousPriceUSD && product.previousPriceUSD > product.priceUSD && (
              <span className="text-xs line-through text-[#29221D]/45 dark:text-[#F6F1E7]/45">
                {formatMoney(product.previousPriceUSD, currency, settings.exchangeRates, lang)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={available <= 0}
            onClick={() => addToCart(product.id, defaultVariant?.sku, 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#603512] text-[#F6F1E7] hover:bg-[#351A0C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t(lang, 'addToCart')}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
