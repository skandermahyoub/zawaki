import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { t } from '../localization/translations';

export const OfflineIndicator: React.FC = () => {
  const { lang } = useApp();
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="bg-[#351A0C] text-[#EBD6A4] text-xs py-2 px-4 flex items-center justify-center gap-2 border-b border-[#EBD6A4]/20">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t(lang, 'offlineNotice')}</span>
    </div>
  );
};
