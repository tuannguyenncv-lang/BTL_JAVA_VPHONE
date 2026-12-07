import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { SmartImage } from '../SmartImage';
import { normalizeStoreInfo } from '../../utils/storefrontDefaults';

export function JournalSection() {
  const { cmsState } = useStore();
  const { sectionsConfig } = normalizeStoreInfo(cmsState.storeInfo);
  const visibleArticles = cmsState.articles.filter((a) => a.isVisible);

  if (!sectionsConfig.journalVisible || visibleArticles.length === 0) return null;

  return (
    <section
      id="journal"
      aria-label="Tạp chí Công nghệ và Đánh giá"
      className="py-16 sm:py-24 px-4 sm:px-8 bg-[#F2EFE9] border-b border-[#E5E2DC]"
    >
      <div className="max-w-[1320px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            {sectionsConfig.journalEyebrow && (
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                {sectionsConfig.journalEyebrow}
              </p>
            )}
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.015em] text-[#1A1A18]">
              {sectionsConfig.journalTitle}
            </h2>
          </div>
          <div className="flex flex-col sm:items-end gap-2">
            {sectionsConfig.journalSubtitle && (
              <p className="text-xs sm:text-sm text-[#666560]">
                {sectionsConfig.journalSubtitle}
              </p>
            )}
            <Link
              to="/tin-tuc"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9E1B1E] hover:underline"
            >
              <span>Xem tất cả tin tức</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visibleArticles.map((article) => {
            const articleSlug = article.slug || article.id;
            const articleUrl = `/tin-tuc/${articleSlug}`;
            return (
              <article
                key={article.id}
                className="group bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] transition-colors duration-200 rounded-sm flex flex-col justify-between"
              >
                <div>
                  <Link
                    to={articleUrl}
                    aria-label={`Đọc bài viết: ${article.title}`}
                    className="block w-full aspect-[16/10] bg-[#ECE8E0] overflow-hidden border-b border-[#E5E2DC]"
                  >
                    <SmartImage
                      src={article.image}
                      alt={article.title}
                      fallbackTitle={article.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#666560]">
                      <span className="font-semibold text-[#9E1B1E]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTime}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{article.publishedAt}</span>
                    </div>

                    <Link to={articleUrl} className="block">
                      <h3 className="text-lg font-bold leading-snug text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors">
                        {article.title}
                      </h3>
                    </Link>

                    <p className="text-sm leading-relaxed text-[#666560] line-clamp-3">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#E5E2DC]/60">
                  <Link
                    to={articleUrl}
                    className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors"
                  >
                    <span>{sectionsConfig.journalReadMoreLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
