import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useStoreData } from '../../contexts/StoreDataContext';
import { pickLocalized } from '../../localization/translations';
import { HomepageSlide } from '../../types';

interface HeroSliderProps {
  slidesOverride?: HomepageSlide[];
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ slidesOverride }) => {
  const { lang } = useApp();
  const { slides: storeSlides } = useStoreData();
  const slides = (slidesOverride ?? storeSlides).filter((s) => s.enabled);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const current = slides[safeIndex];
  const duration = current?.durationMs || 6500;

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    setProgress(0);
    const startedAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setProgress(pct);
      if (elapsed >= duration) {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [safeIndex, slides.length, duration, paused]);

  if (!current) return null;

  const copy = pickLocalized(current.translations, lang);
  const goTo = (idx: number) => {
    setProgress(0);
    setActiveIndex((idx + slides.length) % slides.length);
  };

  return (
    <section className="relative w-full min-h-[520px] lg:min-h-[640px] bg-[#351A0C] text-[#F6F1E7] overflow-hidden flex items-end">
      {/* Background Media */}
      {current.mediaType === 'video' && current.videoUrl ? (
        <video
          key={current.id}
          src={current.videoUrl}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ objectPosition: current.focalPoint || 'center' }}
        />
      ) : (
        <picture>
          {current.mobileImage && <source media="(max-width: 767px)" srcSet={current.mobileImage} />}
          <img
            key={current.id}
            src={current.desktopImage}
            alt={copy.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
            style={{ objectPosition: current.focalPoint || 'center' }}
          />
        </picture>
      )}

      {/* Measured Contrast Scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#1A0D06]/90 via-[#351A0C]/45 to-[#1A0D06]/25" />

      {/* Content Overlay */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-2xl space-y-4">
          {copy.kicker && (
            <p className="text-xs tracking-widest uppercase text-[#EBD6A4] font-medium">
              {copy.kicker}
            </p>
          )}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-display font-semibold leading-[1.12] text-[#FFFFFF]">
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base text-[#F6F1E7]/90 leading-relaxed max-w-xl">
            {copy.subtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              to={`/${lang}${current.primaryCtaLink}`}
              className="px-6 py-3 bg-[#EBD6A4] text-[#351A0C] text-sm font-semibold hover:bg-[#FFFFFF] transition-colors"
            >
              {copy.primaryCta}
            </Link>
            {copy.secondaryCta && current.secondaryCtaLink && (
              <Link
                to={`/${lang}${current.secondaryCtaLink}`}
                className="px-6 py-3 border border-[#EBD6A4]/60 text-[#F6F1E7] text-sm font-medium hover:bg-[#EBD6A4]/15 transition-colors"
              >
                {copy.secondaryCta}
              </Link>
            )}
          </div>
        </div>

        {/* Controls */}
        {slides.length > 1 && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play slider' : 'Pause slider'}
              className="p-2.5 border border-[#EBD6A4]/35 bg-[#1A0D06]/50 text-[#EBD6A4] hover:bg-[#EBD6A4] hover:text-[#351A0C] transition-colors"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous slide"
              className="p-2.5 border border-[#EBD6A4]/35 bg-[#1A0D06]/50 text-[#EBD6A4] hover:bg-[#EBD6A4] hover:text-[#351A0C] transition-colors"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <span className="text-xs font-mono tabular-nums text-[#EBD6A4] px-1">
              {String(safeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next slide"
              className="p-2.5 border border-[#EBD6A4]/35 bg-[#1A0D06]/50 text-[#EBD6A4] hover:bg-[#EBD6A4] hover:text-[#351A0C] transition-colors"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        )}
      </div>

      {/* Timed Progress Indicator */}
      <div className="absolute bottom-0 inset-x-0 z-20 h-1 bg-[#FFFFFF]/15">
        <div
          className="h-full bg-[#EBD6A4] transition-none"
          style={{ width: `${slides.length === 1 ? 100 : progress}%` }}
        />
      </div>
    </section>
  );
};
