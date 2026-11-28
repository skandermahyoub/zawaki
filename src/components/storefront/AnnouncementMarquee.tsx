import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized } from '../../localization/translations';
import { Announcement } from '../../types';

interface AnnouncementMarqueeProps {
  itemsOverride?: Announcement[];
}

export const AnnouncementMarquee: React.FC<AnnouncementMarqueeProps> = ({ itemsOverride }) => {
  const { lang } = useApp();
  const { announcements: storeAnnouncements } = useStoreData();
  const items = (itemsOverride ?? storeAnnouncements).filter((a) => a.enabled);

  if (items.length === 0) return null;

  const speed = items[0]?.speedSeconds || 36;
  const pauseOnHover = items.some((a) => a.pauseOnHover);
  const animClass = lang === 'ar' ? 'animate-marquee-rtl' : 'animate-marquee-ltr';

  const renderGroup = (prefix: string) => (
    <div className="flex items-center gap-10 px-5 shrink-0">
      {items.map((item) => {
        const text = pickLocalized(item.translations, lang);
        const content = (
          <span
            className="text-xs font-medium tracking-wide whitespace-nowrap"
            style={{ color: item.color || '#EBD6A4' }}
          >
            {text}
          </span>
        );
        return (
          <div key={`${prefix}_${item.id}`} className="flex items-center gap-10">
            {item.link ? (
              <Link to={`/${lang}${item.link}`} className="hover:underline">
                {content}
              </Link>
            ) : (
              content
            )}
            <span aria-hidden="true" className="text-[#EBD6A4]/40 text-xs">
              ◆
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className={`w-full overflow-hidden bg-[#29221D] border-y border-[#EBD6A4]/15 py-2.5 ${
        pauseOnHover ? 'marquee-pause-on-hover' : ''
      }`}
      style={{ '--marquee-duration': `${speed}s` } as React.CSSProperties}
    >
      <div className={animClass}>
        {renderGroup('a')}
        {renderGroup('b')}
      </div>
    </div>
  );
};
