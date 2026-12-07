import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useSmoothScroll } from '../SmoothScrollProvider';
import { SmartImage } from '../SmartImage';
import { normalizeStoreInfo } from '../../utils/storefrontDefaults';

export function BrandsSection() {
  const { cmsState, activeCategory, setActiveCategory } = useStore();
  const { scrollToTarget } = useSmoothScroll();
  const { sectionsConfig } = normalizeStoreInfo(cmsState.storeInfo);

  const visibleBrands = cmsState.brands.filter((b) => b.isVisible);
  if (!sectionsConfig.brandsVisible || visibleBrands.length === 0) return null;

  return (
    <section
      id="brands"
      aria-label="Thương hiệu phân phối"
      className="py-16 sm:py-20 px-4 sm:px-8 border-b border-[#E5E2DC] bg-[#F9F8F6]"
    >
      <div className="max-w-[1320px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            {sectionsConfig.brandsEyebrow && (
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                {sectionsConfig.brandsEyebrow}
              </p>
            )}
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.015em] text-[#1A1A18]">
              {sectionsConfig.brandsTitle}
            </h2>
          </div>
          {sectionsConfig.brandsSubtitle && (
            <p className="text-xs sm:text-sm text-[#666560]">
              {sectionsConfig.brandsSubtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleBrands.map((brand) => {
            const isSelected = activeCategory === brand.categoryKey;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => {
                  setActiveCategory(brand.categoryKey);
                  scrollToTarget('#catalog');
                }}
                className={`group text-left bg-white border transition-colors duration-200 rounded-sm overflow-hidden cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#9E1B1E]'
                    : 'border-[#E5E2DC] hover:border-[#9E1B1E]'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-[#F2EFE9] overflow-hidden border-b border-[#E5E2DC]">
                  <SmartImage
                    src={brand.image}
                    alt={brand.name}
                    fallbackTitle={brand.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base font-bold text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors truncate">
                      {brand.name}
                    </h3>
                    <p className="text-xs text-[#666560] truncate">
                      {brand.subtitle}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-[#666560] group-hover:text-[#9E1B1E] transition-colors mt-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
