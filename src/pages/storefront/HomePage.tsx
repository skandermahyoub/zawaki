import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { t } from '../../localization/translations';
import { DynamicHomepageRenderer } from '../../components/storefront/DynamicHomepageRenderer';

export const HomePage: React.FC = () => {
  const { lang } = useApp();
  const { loading, isDemoFallback, settings } = useStoreData();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-sm text-[#603512] dark:text-[#EBD6A4]">{t(lang, 'loading')}</p>
      </div>
    );
  }

  return (
    <div>
      {(isDemoFallback || settings.demoDataSeeded) && (
        <div className="bg-[#F6F1E7] dark:bg-[#29221D] border-b border-[#603512]/10 dark:border-[#EBD6A4]/10 py-1.5 px-4 text-center text-[11px] text-[#603512]/80 dark:text-[#EBD6A4]/80">
          {t(lang, 'demoNotice')}
        </div>
      )}
      <DynamicHomepageRenderer />
    </div>
  );
};
