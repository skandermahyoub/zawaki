import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MessageCircle, ShoppingBag, Store, User } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { buildWhatsAppUrl, formatMoney } from '../../utils/formatting';

export const MobileBottomBar: React.FC = () => {
  const { lang, currency, cart, setCartOpen } = useApp();
  const { products, settings } = useStoreData();
  const location = useLocation();

  const totalCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  const whatsappHref = useMemo(() => {
    const targetNumber = settings.cartWhatsappNumber || settings.whatsappNumber;
    if (cart.length === 0) {
      const greeting =
        lang === 'ar'
          ? 'مرحباً زواكي، أود الاستفسار عن منتجات العود والبخور.'
          : lang === 'id'
            ? 'Halo ZAWAKI, saya ingin bertanya tentang produk gaharu dan parfum.'
            : 'Hello ZAWAKI, I would like to inquire about your oud and fragrance collection.';
      return buildWhatsAppUrl(targetNumber, greeting);
    }

    const lines = cart
      .map((ci) => {
        const p = products.find((x) => x.id === ci.productId);
        if (!p) return null;
        const v = p.variants?.find((vx) => vx.sku === ci.variantSku);
        const unit = v ? v.priceUSD : p.priceUSD;
        const title = pickLocalized(p.translations, lang).name;
        const vText = v ? ` (${pickLocalized(v.label, lang)})` : '';
        return `• ${title}${vText} × ${ci.quantity} — ${formatMoney(unit * ci.quantity, currency, settings.exchangeRates, lang)}`;
      })
      .filter(Boolean);

    const subUSD = cart.reduce((sum, ci) => {
      const p = products.find((x) => x.id === ci.productId);
      if (!p) return sum;
      const v = p.variants?.find((vx) => vx.sku === ci.variantSku);
      return sum + (v ? v.priceUSD : p.priceUSD) * ci.quantity;
    }, 0);

    const header =
      lang === 'ar'
        ? 'طلب سلة تسوق جديد من متجر زواكي:'
        : lang === 'id'
          ? 'Pesanan Tas Belanja Baru ZAWAKI:'
          : 'New ZAWAKI Shopping Bag Order:';
    const totalLabel =
      lang === 'ar'
        ? `الإجمالي التقريبي: ${formatMoney(subUSD, currency, settings.exchangeRates, lang)}`
        : `Estimated Total: ${formatMoney(subUSD, currency, settings.exchangeRates, lang)}`;

    return buildWhatsAppUrl(targetNumber, `${header}\n\n${lines.join('\n')}\n\n${totalLabel}`);
  }, [cart, products, currency, settings, lang]);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFFFF]/95 dark:bg-[#1E1612]/95 backdrop-blur-md border-t border-[#603512]/15 dark:border-[#EBD6A4]/15 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14 max-w-lg mx-auto">
        <Link
          to={`/${lang}`}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors ${
            isActive(`/${lang}`)
              ? 'text-[#603512] dark:text-[#EBD6A4] font-semibold'
              : 'text-[#29221D]/70 dark:text-[#F6F1E7]/70'
          }`}
        >
          <Home className="w-4 h-4" />
          <span className="truncate max-w-[60px]">{t(lang, 'navHome')}</span>
        </Link>

        <Link
          to={`/${lang}/shop`}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors ${
            location.pathname.startsWith(`/${lang}/shop`)
              ? 'text-[#603512] dark:text-[#EBD6A4] font-semibold'
              : 'text-[#29221D]/70 dark:text-[#F6F1E7]/70'
          }`}
        >
          <Store className="w-4 h-4" />
          <span className="truncate max-w-[60px]">{t(lang, 'navShop')}</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          aria-label={t(lang, 'cart')}
          className="relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-semibold text-[#603512] dark:text-[#EBD6A4]"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-4 px-1 bg-[#351A0C] dark:bg-[#EBD6A4] text-[#EBD6A4] dark:text-[#351A0C] text-[9px] font-mono font-bold flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </div>
          <span className="truncate max-w-[60px]">{lang === 'ar' ? 'السلة' : 'Bag'}</span>
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t(lang, 'whatsappConcierge')}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium text-emerald-800 dark:text-emerald-400"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="truncate max-w-[64px]">{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
        </a>

        <Link
          to={`/${lang}/account`}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors ${
            location.pathname.startsWith(`/${lang}/account`)
              ? 'text-[#603512] dark:text-[#EBD6A4] font-semibold'
              : 'text-[#29221D]/70 dark:text-[#F6F1E7]/70'
          }`}
        >
          <User className="w-4 h-4" />
          <span className="truncate max-w-[60px]">{t(lang, 'navAccount')}</span>
        </Link>
      </div>
    </nav>
  );
};
