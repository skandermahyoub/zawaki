import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';
import { buildWhatsAppUrl, formatMoney } from '../../utils/formatting';

export const CartDrawer: React.FC = () => {
  const { lang, currency, cart, isCartOpen, setCartOpen, updateCartQty, removeFromCart } = useApp();
  const { products, settings } = useStoreData();
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const enriched = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const variant = product.variants?.find((v) => v.sku === item.variantSku);
      const unitUSD = variant ? variant.priceUSD : product.priceUSD;
      return {
        ...item,
        product,
        variant,
        unitUSD,
        lineUSD: unitUSD * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotalUSD = enriched.reduce((sum, i) => sum + i.lineUSD, 0);

  const whatsappBagUrl = (() => {
    const targetNum = settings.cartWhatsappNumber || settings.whatsappNumber;
    const itemLines = enriched.map((entry) => {
      const name = pickLocalized(entry.product.translations, lang).name;
      const vLabel = entry.variant ? ` (${pickLocalized(entry.variant.label, lang)})` : '';
      const sku = entry.variant ? entry.variant.sku : entry.product.sku;
      return `• ${name}${vLabel} [${sku}] × ${entry.quantity} = ${formatMoney(entry.lineUSD, currency, settings.exchangeRates, lang)}`;
    });
    const heading =
      lang === 'ar'
        ? 'السلام عليكم زواكي، أود إتمام طلب سلة التسوق التالية:'
        : lang === 'id'
          ? 'Halo ZAWAKI, saya ingin memesan produk dalam tas belanja berikut:'
          : 'Hello ZAWAKI Orders Desk, I would like to submit my shopping bag:';
    const subtotalText = `${t(lang, 'subtotal')}: ${formatMoney(subtotalUSD, currency, settings.exchangeRates, lang)}`;
    return buildWhatsAppUrl(targetNum, `${heading}\n\n${itemLines.join('\n')}\n\n${subtotalText}`);
  })();

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setCartOpen(false)} />
      <aside className="relative w-full max-w-md bg-[#F6F1E7] dark:bg-[#1E1612] text-[#29221D] dark:text-[#F6F1E7] h-full flex flex-col justify-between shadow-2xl border-s border-[#603512]/15">
        <div className="px-6 py-5 border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 flex items-center justify-between">
          <h2 className="text-xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
            {t(lang, 'cart')} ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-1.5 hover:text-[#603512] dark:hover:text-[#EBD6A4]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {enriched.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#29221D]/70 dark:text-[#F6F1E7]/70">{t(lang, 'emptyCart')}</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate(`/${lang}/shop`);
                }}
                className="px-5 py-2.5 bg-[#603512] text-[#F6F1E7] text-xs font-medium hover:bg-[#351A0C]"
              >
                {t(lang, 'viewAllProducts')}
              </button>
            </div>
          ) : (
            enriched.map((entry) => {
              const name = pickLocalized(entry.product.translations, lang).name;
              const variantLabel = entry.variant ? pickLocalized(entry.variant.label, lang) : null;
              return (
                <div
                  key={`${entry.productId}_${entry.variantSku || 'base'}`}
                  className="flex gap-4 pb-5 border-b border-[#603512]/10 dark:border-[#EBD6A4]/10"
                >
                  <img
                    src={entry.product.images[0]}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 object-cover bg-white shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold truncate">{name}</h3>
                    {variantLabel && (
                      <p className="text-xs text-[#29221D]/65 dark:text-[#F6F1E7]/65">{variantLabel}</p>
                    )}
                    <p className="text-xs font-medium text-[#603512] dark:text-[#EBD6A4] tabular-nums">
                      {formatMoney(entry.unitUSD, currency, settings.exchangeRates, lang)}
                    </p>
                    <div className="flex items-center justify-between pt-2">
                      <div className="inline-flex items-center border border-[#603512]/25 dark:border-[#EBD6A4]/25">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateCartQty(entry.productId, entry.variantSku, entry.quantity - 1)}
                          className="p-1.5 hover:bg-[#603512]/10"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-mono tabular-nums">{entry.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateCartQty(entry.productId, entry.variantSku, entry.quantity + 1)}
                          className="p-1.5 hover:bg-[#603512]/10"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeFromCart(entry.productId, entry.variantSku)}
                        className="text-[#29221D]/50 dark:text-[#F6F1E7]/50 hover:text-red-700 dark:hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {enriched.length > 0 && (
          <div className="p-6 bg-[#FFFFFF] dark:bg-[#29221D] border-t border-[#603512]/15 dark:border-[#EBD6A4]/15 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#29221D]/75 dark:text-[#F6F1E7]/75">{t(lang, 'subtotal')}</span>
              <span className="font-semibold tabular-nums text-base text-[#351A0C] dark:text-[#EBD6A4]">
                {formatMoney(subtotalUSD, currency, settings.exchangeRates, lang)}
              </span>
            </div>
            <p className="text-[11px] text-[#29221D]/60 dark:text-[#F6F1E7]/60">
              {lang === 'ar'
                ? 'يتم احتساب الشحن والضريبة والخصومات بدقة عند إتمام الطلب.'
                : lang === 'id'
                  ? 'Ongkos kirim, pajak, dan kupon dihitung secara akurat di halaman pembayaran.'
                  : 'Shipping, taxes, and coupon privileges are validated at checkout.'}
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate(`/${lang}/checkout`);
                }}
                className="w-full py-3 bg-[#603512] text-[#F6F1E7] text-sm font-medium hover:bg-[#351A0C] transition-colors"
              >
                {t(lang, 'checkout')}
              </button>
              <a
                href={whatsappBagUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 border border-emerald-700/40 bg-emerald-900/10 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-900/20 text-xs font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t(lang, 'sendCartWhatsApp')}</span>
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
