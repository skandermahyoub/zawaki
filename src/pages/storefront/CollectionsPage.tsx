import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized, t } from '../../localization/translations';

export const CollectionsPage: React.FC = () => {
  const { lang } = useApp();
  const { collections, products } = useStoreData();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-12">
      <div className="space-y-3 border-b border-[#603512]/15 dark:border-[#EBD6A4]/15 pb-8">
        <p className="text-xs uppercase tracking-widest text-[#603512] dark:text-[#EBD6A4]">ZAWAKI</p>
        <h1 className="text-3xl sm:text-5xl font-display font-semibold text-[#351A0C] dark:text-[#EBD6A4]">
          {t(lang, 'navCollections')}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {collections.map((col) => {
          const copy = pickLocalized(col.translations, lang);
          const count = products.filter((p) => p.collectionIds?.includes(col.id)).length;
          return (
            <Link
              key={col.id}
              to={`/${lang}/shop?collection=${col.id}`}
              className="group bg-[#FFFFFF] dark:bg-[#29221D] border border-[#603512]/15 dark:border-[#EBD6A4]/15 overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#351A0C]">
                {col.heroImage && (
                  <img
                    src={col.heroImage}
                    alt={copy.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <p className="text-xs text-[#603512] dark:text-[#EBD6A4]">{copy.subtitle}</p>
                  <h2 className="text-2xl font-display font-semibold">{copy.name}</h2>
                  <p className="text-xs opacity-75 leading-relaxed">{copy.description}</p>
                </div>
                <div className="pt-3 border-t border-[#603512]/10 flex items-center justify-between text-xs font-medium">
                  <span className="font-mono opacity-65">{count} {lang === 'ar' ? 'إصدارات' : lang === 'id' ? 'Produk' : 'Creations'}</span>
                  <span className="inline-flex items-center gap-1 text-[#603512] dark:text-[#EBD6A4]">
                    <span>{t(lang, 'navShop')}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
