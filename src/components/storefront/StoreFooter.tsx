import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { LANGUAGES, t } from '../../localization/translations';
import { CurrencyCode, Lang } from '../../types';
import { PRIMARY_CURRENCIES } from '../../utils/formatting';
import { BrandLogo } from '../BrandLogo';
import { PWAInstallButton } from '../PWAInstallButton';

export const StoreFooter: React.FC = () => {
  const { lang, setLang, currency, setCurrency, showToast } = useApp();
  const { settings } = useStoreData();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');

  const handleLanguageSwitch = (nextLang: Lang) => {
    setLang(nextLang);
    const segments = location.pathname.split('/');
    if (segments[1] && ['ar', 'en', 'id'].includes(segments[1])) {
      segments[1] = nextLang;
      navigate(`${segments.join('/')}${location.search}`);
    } else {
      navigate(`/${nextLang}`);
    }
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    setEmail('');
    showToast(
      lang === 'ar'
        ? 'تم تسجيلك في قائمة زواكي الخاصة بنجاح.'
        : lang === 'id'
          ? 'Anda berhasil terdaftar di Buletin Eksklusif ZAWAKI.'
          : 'Subscribed to the ZAWAKI Private Dispatch.',
      'success'
    );
  };

  const copyright =
    lang === 'ar'
      ? settings.footerConfig.copyrightAr
      : lang === 'id'
        ? settings.footerConfig.copyrightId
        : settings.footerConfig.copyrightEn;

  return (
    <footer className="bg-[#351A0C] text-[#F6F1E7] border-t border-[#EBD6A4]/15">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo variant="dark-bg" className="h-12 w-auto" />
            <p className="text-sm text-[#F6F1E7]/80 leading-relaxed max-w-sm">
              {lang === 'ar'
                ? 'زواكي علامة عطور وبخور فاخرة تنتمي إلى المري لتجارة العود، تجمع بين إرث العود الإندونيسي الأصيل وفنون التوليف اليمنية.'
                : lang === 'id'
                  ? 'ZAWAKI adalah rumah wewangian mewah milik Al Marri Oud Trading yang memadukan warisan gaharu Indonesia dan seni peracikan Yaman.'
                  : 'ZAWAKI is a luxury oud, bakhoor, and fragrance house by Al Marri Oud Trading, uniting Indonesian agarwood provenance with Yemeni artistry.'}
            </p>
            <p className="text-xs text-[#EBD6A4] tracking-wide">
              {lang === 'ar' ? settings.taglineAr : lang === 'id' ? settings.taglineId : settings.taglineEn}
            </p>
            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </div>

          {/* Discover */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-[#EBD6A4] font-semibold">
              {lang === 'ar' ? 'اكتشف' : lang === 'id' ? 'Jelajahi' : 'Discover'}
            </h4>
            <ul className="space-y-2 text-sm text-[#F6F1E7]/80">
              <li><Link to={`/${lang}/about`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navAbout')}</Link></li>
              <li><Link to={`/${lang}/collections`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navCollections')}</Link></li>
              <li><Link to={`/${lang}/journal`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navJournal')}</Link></li>
              <li><Link to={`/${lang}/scent-finder`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'scentFinder')}</Link></li>
              <li><Link to={`/${lang}/gift-concierge`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'giftConcierge')}</Link></li>
              <li><Link to={`/${lang}/verify`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navVerify')}</Link></li>
              <li><Link to={`/${lang}/b2b`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navB2B')}</Link></li>
            </ul>
          </div>

          {/* Shopping & Care */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-[#EBD6A4] font-semibold">
              {lang === 'ar' ? 'التسوق والرعاية' : lang === 'id' ? 'Belanja & Layanan' : 'Shopping & Care'}
            </h4>
            <ul className="space-y-2 text-sm text-[#F6F1E7]/80">
              <li><Link to={`/${lang}/shop`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'viewAllProducts')}</Link></li>
              <li><Link to={`/${lang}/shop?filter=bestsellers`} className="hover:text-[#EBD6A4] transition-colors">{lang === 'ar' ? 'الأكثر مبيعاً' : lang === 'id' ? 'Terlaris' : 'Best Sellers'}</Link></li>
              <li><Link to={`/${lang}/shop?filter=new`} className="hover:text-[#EBD6A4] transition-colors">{lang === 'ar' ? 'وصل حديثاً' : lang === 'id' ? 'Terbaru' : 'New Arrivals'}</Link></li>
              <li><Link to={`/${lang}/account`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navAccount')}</Link></li>
              <li><Link to={`/${lang}/contact`} className="hover:text-[#EBD6A4] transition-colors">{t(lang, 'navContact')}</Link></li>
            </ul>
          </div>

          {/* Legal & Connect */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-[#EBD6A4] font-semibold">
              {lang === 'ar' ? 'السياسات والتواصل' : lang === 'id' ? 'Kebijakan & Kontak' : 'Legal & Connect'}
            </h4>
            <ul className="space-y-2 text-sm text-[#F6F1E7]/80">
              <li><Link to={`/${lang}/page/privacy`} className="hover:text-[#EBD6A4] transition-colors">{lang === 'ar' ? 'سياسة الخصوصية' : lang === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'}</Link></li>
              <li><Link to={`/${lang}/page/terms`} className="hover:text-[#EBD6A4] transition-colors">{lang === 'ar' ? 'الشروط والأحكام' : lang === 'id' ? 'Syarat & Ketentuan' : 'Terms & Conditions'}</Link></li>
              <li><Link to={`/${lang}/page/refund`} className="hover:text-[#EBD6A4] transition-colors">{lang === 'ar' ? 'الاسترجاع' : lang === 'id' ? 'Pengembalian' : 'Refund Policy'}</Link></li>
              <li><Link to={`/${lang}/page/shipping-policy`} className="hover:text-[#EBD6A4] transition-colors">{lang === 'ar' ? 'سياسة الشحن' : lang === 'id' ? 'Kebijakan Kirim' : 'Shipping Policy'}</Link></li>
              <li className="pt-1 font-mono text-xs text-[#EBD6A4]">{settings.contactPhone}</li>
              <li className="text-xs text-[#F6F1E7]/70">{settings.contactEmail}</li>
            </ul>
          </div>

          {/* Newsletter */}
          {settings.footerConfig.showNewsletter && (
            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs uppercase tracking-widest text-[#EBD6A4] font-semibold">
                {t(lang, 'newsletterTitle')}
              </h4>
              <p className="text-xs text-[#F6F1E7]/75 leading-relaxed">
                {t(lang, 'newsletterSubtitle')}
              </p>
              <form onSubmit={handleNewsletter} className="space-y-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className="w-full px-3 py-2 text-xs bg-[#29221D] border border-[#EBD6A4]/25 text-[#F6F1E7] placeholder:text-[#F6F1E7]/40 focus:outline-none focus:border-[#EBD6A4]"
                />
                <button
                  type="submit"
                  className="w-full py-2 text-xs font-medium bg-[#EBD6A4] text-[#351A0C] hover:bg-[#F6F1E7] transition-colors"
                >
                  {t(lang, 'subscribe')}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Footer */}
        <div className="pt-8 border-t border-[#EBD6A4]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F6F1E7]/70">
          <p>{copyright}</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>COD · Yemeni Digital Wallets · Bank Transfer</span>
            <div className="flex items-center gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => handleLanguageSwitch(l.code)}
                  className={`px-2 py-1 border ${
                    lang === l.code
                      ? 'border-[#EBD6A4] text-[#EBD6A4]'
                      : 'border-[#EBD6A4]/20 text-[#F6F1E7]/70 hover:text-[#F6F1E7]'
                  }`}
                >
                  {l.nativeName}
                </button>
              ))}
            </div>
            <select
              aria-label="Footer Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-[#29221D] border border-[#EBD6A4]/25 px-2 py-1 font-mono text-[#EBD6A4] focus:outline-none"
            >
              {PRIMARY_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {lang === 'ar' ? c.nameAr : lang === 'id' ? c.nameId : c.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </footer>
  );
};
