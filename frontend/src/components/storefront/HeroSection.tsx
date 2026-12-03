import React from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useSmoothScroll } from '../SmoothScrollProvider';
import { SmartImage } from '../SmartImage';

export function HeroSection() {
  const { cmsState, setIsBookingOpen, setActiveCategory } = useStore();
  const { scrollToTarget } = useSmoothScroll();
  const { hero } = cmsState;

  if (!hero.isVisible) return null;

  return (
    <section
      aria-label="Giới thiệu VPhone Flagship"
      className="bg-[#F2EFE9] border-b border-[#E5E2DC]"
    >
      <div className="max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Editorial Column */}
        <div className="lg:col-span-6 px-4 sm:px-8 lg:py-20 py-12 flex flex-col justify-between gap-8 lg:pr-12">
          <div className="space-y-6">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
              {hero.eyebrow}
            </p>

            <h1 className="text-[clamp(2rem,3.6vw,3.25rem)] font-bold leading-[1.12] tracking-[-0.02em] text-[#1A1A18] text-balance">
              {hero.title}
            </h1>

            <p className="text-[15px] sm:text-base leading-[1.7] text-[#666560] max-w-[56ch]">
              {hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  scrollToTarget('#catalog');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#9E1B1E] hover:bg-[#7A1215] transition-colors duration-200 rounded-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{hero.primaryCtaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsBookingOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#1A1A18] border border-[#1A1A18] bg-transparent hover:bg-[#1A1A18] hover:text-white transition-colors duration-200 rounded-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calendar className="w-4 h-4 stroke-[1.75]" />
                <span>{hero.secondaryCtaText}</span>
              </button>
            </div>
          </div>

          {/* Unboxed clean trust highlights */}
          {hero.highlights.length > 0 && (
            <div className="pt-6 border-t border-[#E5E2DC] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#666560]">
              {hero.highlights.map((item, idx) => (
                <React.Fragment key={item}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#9E1B1E]">
                      ·
                    </span>
                  )}
                  <span className="text-[#1A1A18]">{item}</span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* Right Full-Bleed Product Photography Column */}
        <div className="lg:col-span-6 relative min-h-[320px] sm:min-h-[420px] lg:min-h-[540px] border-t lg:border-t-0 lg:border-l border-[#E5E2DC] overflow-hidden bg-[#ECE8E0]">
          <SmartImage
            src={hero.image}
            alt={hero.title}
            fallbackTitle="VPhone Flagship Showcase"
            className="w-full h-full lg:h-full object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}
