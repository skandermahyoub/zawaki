import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User as UserIcon,
  X,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { LANGUAGES, pickLocalized, t } from '../../localization/translations';
import { CurrencyCode, Lang } from '../../types';
import { formatMoney, PRIMARY_CURRENCIES } from '../../utils/formatting';
import { BrandLogo } from '../BrandLogo';
import { PWAInstallButton } from '../PWAInstallButton';

export const StoreHeader: React.FC = () => {
  const { lang, setLang, currency, setCurrency, theme, toggleTheme, user, isAdmin, cart, setCartOpen, wishlistIds } =
    useApp();
  const { settings, products } = useStoreData();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const totalItems = useMemo(() => cart.reduce((acc, i) => acc + i.quantity, 0), [cart]);

  const handleLanguageSwitch = (nextLang: Lang) => {
    setLang(nextLang);
    const segments = location.pathname.split('/');
    if (segments[1] && ['ar', 'en', 'id'].includes(segments[1])) {
      segments[1] = nextLang;
      navigate(`${segments.join('/')}${location.search}`);
    } else {
      navigate(`/${nextLang}${location.pathname}`);
    }
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        const hay = [
          p.sku,
          p.translations.ar.name,
          p.translations.en.name,
          p.translations.id.name,
          p.translations.ar.shortDescription,
          p.translations.en.shortDescription,
          p.translations.id.shortDescription,
          p.attributes.fragranceFamily?.en || '',
          p.attributes.origin?.en || '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [products, searchQuery]);

  const openSearchResult = (slug: string, name: string) => {
    setRecentSearches((prev) => [name, ...prev.filter((x) => x !== name)].slice(0, 5));
    setSearchOpen(false);
    setSearchQuery('');
    navigate(`/${lang}/products/${slug}`);
  };

  const navLinks = [
    { to: `/${lang}`, label: t(lang, 'navHome') },
    { to: `/${lang}/shop`, label: t(lang, 'navShop') },
    { to: `/${lang}/collections`, label: t(lang, 'navCollections') },
    { to: `/${lang}/about`, label: t(lang, 'navAbout') },
    { to: `/${lang}/journal`, label: t(lang, 'navJournal') },
    { to: `/${lang}/contact`, label: t(lang, 'navContact') },
  ];

  const isTransparent = settings.headerMode === 'transparent' && location.pathname === `/${lang}`;
  const headerClass = isTransparent
    ? 'sticky top-0 z-40 bg-[#F6F1E7]/90 dark:bg-[#1E1612]/90 backdrop-blur-md border-b border-[#603512]/15 dark:border-[#EBD6A4]/15'
    : settings.headerMode === 'sticky'
      ? 'sticky top-0 z-40 bg-[#FFFFFF]/95 dark:bg-[#1E1612]/95 backdrop-blur-md border-b border-[#603512]/15 dark:border-[#EBD6A4]/15'
      : 'relative z-40 bg-[#FFFFFF] dark:bg-[#1E1612] border-b border-[#603512]/15 dark:border-[#EBD6A4]/15';

  return (
    <>
      {settings.announcementBarEnabled && !bannerDismissed && (
        <div className="bg-[#351A0C] text-[#EBD6A4] text-xs py-2 px-4 flex items-center justify-between gap-4">
          <div className="w-4 shrink-0" />
          <p className="text-center truncate font-medium tracking-wide">
            {lang === 'ar' ? settings.taglineAr : lang === 'id' ? settings.taglineId : settings.taglineEn}
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#EBD6A4]/75 hover:text-[#EBD6A4] transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className={headerClass}>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-18 flex items-center justify-between gap-4">
          {/* Left: Mobile toggle + Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ms-2 text-[#29221D] dark:text-[#F6F1E7] hover:text-[#603512] dark:hover:text-[#EBD6A4]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to={`/${lang}`} className="flex items-center shrink-0 py-1">
              <BrandLogo variant="auto" className="h-10 sm:h-11 w-auto" />
            </Link>
          </div>

          {/* Center: Clean Typography Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#29221D]/85 dark:text-[#F6F1E7]/85">
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    active
                      ? 'border-[#603512] text-[#603512] dark:border-[#EBD6A4] dark:text-[#EBD6A4]'
                      : 'border-transparent hover:text-[#603512] dark:hover:text-[#EBD6A4]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to={`/${lang}/scent-finder`}
              className="whitespace-nowrap shrink-0 py-1 text-[#603512] dark:text-[#EBD6A4] hover:opacity-80 flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t(lang, 'scentFinder')}</span>
            </Link>
          </nav>

          {/* Right: Utility & Primary Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="p-2 text-[#29221D] dark:text-[#F6F1E7] hover:text-[#603512] dark:hover:text-[#EBD6A4] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center border border-[#603512]/20 dark:border-[#EBD6A4]/20">
              <select
                aria-label="Select Language"
                value={lang}
                onChange={(e) => handleLanguageSwitch(e.target.value as Lang)}
                className="bg-transparent text-xs font-medium px-2 py-1.5 text-[#29221D] dark:text-[#F6F1E7] focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#FFFFFF] dark:bg-[#29221D]">
                    {l.code.toUpperCase()}
                  </option>
                ))}
              </select>
              <span className="h-4 w-px bg-[#603512]/20 dark:bg-[#EBD6A4]/20" />
              <select
                aria-label="Select Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-transparent text-xs font-mono px-2 py-1.5 text-[#29221D] dark:text-[#F6F1E7] focus:outline-none cursor-pointer"
              >
                {PRIMARY_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[#FFFFFF] dark:bg-[#29221D]">
                    {c.code === 'YER' ? (lang === 'ar' ? 'YER (قديم)' : 'YER Old') : c.code}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t(lang, 'lightMode') : t(lang, 'darkMode')}
              className="p-2 text-[#29221D] dark:text-[#F6F1E7] hover:text-[#603512] dark:hover:text-[#EBD6A4] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to={`/${lang}/account?tab=wishlist`}
              aria-label={t(lang, 'wishlist')}
              className="relative p-2 text-[#29221D] dark:text-[#F6F1E7] hover:text-[#603512] dark:hover:text-[#EBD6A4]"
            >
              <Heart className="w-4 h-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 end-1 text-[10px] font-mono tabular-nums font-semibold text-[#603512] dark:text-[#EBD6A4]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              to={`/${lang}/account`}
              aria-label={t(lang, 'navAccount')}
              className="p-2 text-[#29221D] dark:text-[#F6F1E7] hover:text-[#603512] dark:hover:text-[#EBD6A4] flex items-center gap-1.5"
            >
              <UserIcon className="w-4 h-4" />
              {user && (
                <span className="hidden xl:inline text-xs font-medium max-w-[90px] truncate">
                  {user.displayName?.split(' ')[0]}
                </span>
              )}
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#351A0C] text-[#EBD6A4] hover:bg-[#603512] transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t(lang, 'navAdmin')}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t(lang, 'cart')}
              className="relative flex items-center gap-1.5 px-3 py-1.5 bg-[#603512] text-[#F6F1E7] hover:bg-[#351A0C] transition-colors text-xs font-medium whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums font-mono">{totalItems}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-[#F6F1E7] dark:bg-[#1E1612] h-full p-6 flex flex-col justify-between overflow-y-auto shadow-xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#603512]/15 pb-4">
                <BrandLogo variant="auto" className="h-9 w-auto" />
                <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-3 text-base font-medium">
                {navLinks.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="py-2 border-b border-[#603512]/10 dark:border-[#EBD6A4]/10"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to={`/${lang}/scent-finder`}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 border-b border-[#603512]/10 dark:border-[#EBD6A4]/10 text-[#603512] dark:text-[#EBD6A4]"
                >
                  {t(lang, 'scentFinder')}
                </Link>
                <Link
                  to={`/${lang}/gift-concierge`}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 border-b border-[#603512]/10 dark:border-[#EBD6A4]/10 text-[#603512] dark:text-[#EBD6A4]"
                >
                  {t(lang, 'giftConcierge')}
                </Link>
                <Link
                  to={`/${lang}/verify`}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 border-b border-[#603512]/10 dark:border-[#EBD6A4]/10 text-[#603512] dark:text-[#EBD6A4]"
                >
                  {t(lang, 'navVerify')}
                </Link>
                <Link
                  to={`/${lang}/b2b`}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 border-b border-[#603512]/10 dark:border-[#EBD6A4]/10 text-[#603512] dark:text-[#EBD6A4]"
                >
                  {t(lang, 'navB2B')}
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="py-2 text-[#603512] dark:text-[#EBD6A4] font-semibold"
                  >
                    {t(lang, 'navAdmin')}
                  </Link>
                )}
              </nav>
            </div>

            <div className="space-y-3 pt-6 border-t border-[#603512]/15">
              <PWAInstallButton className="w-full" />
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      handleLanguageSwitch(l.code);
                      setMobileOpen(false);
                    }}
                    className={`py-2 text-xs border ${
                      lang === l.code
                        ? 'bg-[#603512] text-[#F6F1E7] border-[#603512]'
                        : 'border-[#603512]/25 text-[#29221D] dark:text-[#F6F1E7]'
                    }`}
                  >
                    {l.nativeName}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PRIMARY_CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCurrency(c.code)}
                    className={`py-2 text-[11px] font-mono border ${
                      currency === c.code
                        ? 'bg-[#351A0C] text-[#EBD6A4] border-[#351A0C]'
                        : 'border-[#603512]/25 text-[#29221D] dark:text-[#F6F1E7]'
                    }`}
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Smart Trilingual Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-start justify-center pt-20 px-4">
          <div className="w-full max-w-2xl bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/20 dark:border-[#EBD6A4]/20 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 pb-3">
              <Search className="w-5 h-5 text-[#603512] dark:text-[#EBD6A4] shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full bg-transparent text-base text-[#29221D] dark:text-[#F6F1E7] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1 text-[#29221D]/60 dark:text-[#F6F1E7]/60 hover:text-[#29221D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {searchQuery.trim() === '' && recentSearches.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-[#29221D]/60 dark:text-[#F6F1E7]/60">Recent Searches</p>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setSearchQuery(term)}
                      className="text-xs px-3 py-1 border border-[#603512]/20 hover:bg-[#F6F1E7] dark:hover:bg-[#351A0C]"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchQuery.trim() !== '' && (
              <div className="divide-y divide-[#603512]/10 dark:divide-[#EBD6A4]/10 max-h-96 overflow-y-auto">
                {searchResults.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#29221D]/60 dark:text-[#F6F1E7]/60">
                    {t(lang, 'noResults')}
                  </p>
                ) : (
                  searchResults.map((p) => {
                    const name = pickLocalized(p.translations, lang).name;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openSearchResult(p.slug, name)}
                        className="w-full flex items-center justify-between gap-4 py-3 text-start hover:bg-[#F6F1E7]/60 dark:hover:bg-[#351A0C]/40 px-2 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.images[0]}
                            alt={name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 object-cover bg-[#F6F1E7] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{name}</p>
                            <p className="text-xs text-[#29221D]/60 dark:text-[#F6F1E7]/60 font-mono">
                              {p.sku}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-medium tabular-nums shrink-0 text-[#603512] dark:text-[#EBD6A4]">
                          {formatMoney(p.priceUSD, currency, settings.exchangeRates, lang)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
