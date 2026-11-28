import React from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';

export const AboutPage: React.FC = () => {
  const { lang } = useApp();
  const { pages, settings } = useStoreData();
  const aboutPage = pages.find((p) => p.slug === 'about' || p.id === 'about');
  const pageCopy = aboutPage ? pickLocalized(aboutPage.translations, lang) : null;

  const sections =
    pageCopy?.sections && pageCopy.sections.length > 0
      ? pageCopy.sections
      : [
          {
            heading: lang === 'ar' ? 'المقدمة والتعريف' : lang === 'id' ? 'Pengenalan Merek' : 'Brand Introduction',
            content:
              lang === 'ar'
                ? 'زواكي علامة عطور وبخور إندونيسية يمنية فاخرة تتبع مؤسسة المري لتجارة العود، وتجمع بين أصالة الغابات الإندونيسية وفنون التوليف اليمنية.'
                : lang === 'id'
                  ? 'ZAWAKI adalah merek gaharu, bukhur, dan parfum mewah Indonesia-Yaman milik Al Marri Oud Trading.'
                  : 'ZAWAKI is a premium Indonesian-Yemeni brand specializing in oud, incense, and perfumes, belonging to Al Marri Oud Trading.',
          },
        ];

  return (
    <div className="bg-[#F6F1E7] dark:bg-[#1E1612]">
      {/* Hero Banner */}
      <section className="bg-[#351A0C] text-[#F6F1E7] py-16 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs uppercase tracking-widest text-[#EBD6A4]">
              {lang === 'ar' ? settings.parentCompanyAr : settings.parentCompanyEn}
            </p>
            <h1 className="text-3xl sm:text-5xl font-display font-semibold leading-tight text-[#FFFFFF]">
              {pageCopy?.title || t(lang, 'navAbout')}
            </h1>
            <p className="text-base text-[#F6F1E7]/85 leading-relaxed max-w-2xl">
              {pageCopy?.body}
            </p>
            <div className="pt-2">
              <a
                href={aboutPage?.documentUrl || '/api/corporate-profile.pdf'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#EBD6A4] text-[#351A0C] text-sm font-semibold hover:bg-[#FFFFFF] transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{t(lang, 'downloadCorporateProfile')}</span>
              </a>
            </div>
          </div>
          <div className="lg:col-span-5">
            <img
              src="/src/assets/images/hero_oud_sanctuary_1795831258749.jpg"
              alt="ZAWAKI Heritage"
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover border border-[#EBD6A4]/20"
            />
          </div>
        </div>
      </section>

      {/* Institutional Chapters */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sections.map((sec, idx) => (
            <div
              key={idx}
              className="p-7 bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/12 dark:border-[#EBD6A4]/15 space-y-3"
            >
              <span className="font-mono text-xs text-[#603512] dark:text-[#EBD6A4]">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <h2 className="text-xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
                {sec.heading}
              </h2>
              <p className="text-sm text-[#29221D]/80 dark:text-[#F6F1E7]/80 leading-relaxed">
                {sec.content}
              </p>
            </div>
          ))}

          {/* Parent Company & Dual Heritage Card */}
          <div className="p-7 bg-[#351A0C] text-[#F6F1E7] space-y-3">
            <span className="font-mono text-xs text-[#EBD6A4]">06.</span>
            <h2 className="text-xl font-display font-semibold text-[#EBD6A4]">
              {lang === 'ar' ? 'المري لتجارة العود' : 'Al Marri Oud Trading'}
            </h2>
            <p className="text-sm text-[#F6F1E7]/85 leading-relaxed">
              {lang === 'ar'
                ? 'الشركة الأم المالكة لعلامة زواكي، تشرف على سلاسل التوريد المباشر من إندونيسيا ومعامل التوليف والتعتيق في اليمن وفق أعلى معايير الحوكمة والجودة.'
                : lang === 'id'
                  ? 'Perusahaan induk di balik ZAWAKI yang mengawasi rantai pasok langsung dari Indonesia serta penyulingan dan peracikan di Yaman.'
                  : 'The parent enterprise behind ZAWAKI, overseeing direct Indonesian forestry sourcing, distillation, and Yemeni blending houses.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
