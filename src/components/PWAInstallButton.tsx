import React from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { t } from '../localization/translations';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang } = useApp();
  const { canInstall, isInstalled, triggerInstall } = usePWAInstall();

  if (isInstalled || !canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => triggerInstall()}
      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#EBD6A4] text-[#351A0C] hover:bg-[#F6F1E7] transition-colors ${className}`}
    >
      <Download className="w-3.5 h-3.5 shrink-0" />
      <span>{t(lang, 'installApp')}</span>
    </button>
  );
};
