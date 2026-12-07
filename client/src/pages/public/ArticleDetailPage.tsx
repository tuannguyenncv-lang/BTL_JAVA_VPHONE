import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, Clock, Share2, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiGetArticleBySlug } from '../../api';
import type { Article } from '../../types/cms';
import { StorefrontHeader } from '../../components/storefront/StorefrontHeader';
import { FooterSection } from '../../components/storefront/FooterSection';
import { FloatingContact } from '../../components/storefront/FloatingContact';
import { SearchOverlay } from '../../components/storefront/SearchOverlay';
import { CartDrawer } from '../../components/storefront/CartDrawer';
import { BookingModal, PolicyModal } from '../../components/storefront/StorefrontModals';
import { CustomerModals } from '../../components/storefront/CustomerModals';
import { SmartImage } from '../../components/SmartImage';
import { SmoothScrollProvider } from '../../components/SmoothScrollProvider';

function setMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { cmsState, isAnyModalOpen } = useStore();

  const cachedArticle = cmsState.articles.find(
    (a) => a.slug === slug || a.id === slug,
  );
  const [article, setArticle] = useState<Article | null>(cachedArticle || null);
  const [isLoading, setIsLoading] = useState(!cachedArticle);
  const [notFound, setNotFound] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!slug) return;
    let active = true;
    setIsLoading(!cachedArticle);
    setNotFound(false);

    apiGetArticleBySlug(slug).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setArticle(res.data);
        setNotFound(false);
      } else if (!cachedArticle) {
        setNotFound(true);
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  // Update SEO document title, meta description, Open Graph, and canonical link
  useEffect(() => {
    if (!article) return;
    const prevTitle = document.title;
    document.title = `${article.title} | VPhone Flagship Boutique`;
    setMetaTag('meta[name="description"]', 'name', 'description', article.excerpt || article.title);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', article.title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', article.excerpt || article.title);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'article');
    if (article.image) {
      setMetaTag('meta[property="og:image"]', 'property', 'og:image', article.image);
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}/tin-tuc/${article.slug || article.id}`;

    return () => {
      document.title = prevTitle;
    };
  }, [article]);

  const relatedArticles = cmsState.articles
    .filter((a) => a.isVisible && a.id !== article?.id)
    .slice(0, 3);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <SmoothScrollProvider paused={isAnyModalOpen}>
      <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#1A1A18]">
      <StorefrontHeader />

      <main className="flex-1">
        {isLoading ? (
          <div className="max-w-4xl mx-auto px-4 sm:px-8 py-20 text-center text-sm text-[#666560]">
            Đang tải bài viết...
          </div>
        ) : notFound || !article ? (
          <div className="max-w-2xl mx-auto px-4 sm:px-8 py-24 text-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E1B1E]">
              404 — Không tìm thấy bài viết
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A18]">
              Bài viết không tồn tại hoặc đã bị gỡ bỏ
            </h1>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] text-white hover:bg-[#7A1215] rounded-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Editorial Article Header */}
            <article className="max-w-4xl mx-auto px-4 sm:px-8 pt-10 pb-16">
              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#666560]">
                <Link to="/" className="hover:text-[#9E1B1E] transition-colors">
                  Trang chủ
                </Link>
                <span>/</span>
                <Link to="/#journal" className="hover:text-[#9E1B1E] transition-colors">
                  Tạp chí Công nghệ
                </Link>
                <span>/</span>
                <span className="text-[#1A1A18] font-medium truncate max-w-xs">
                  {article.category}
                </span>
              </nav>

              <header className="space-y-5 mb-10">
                <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                  {article.category}
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.16] tracking-[-0.02em] text-[#1A1A18] text-balance">
                  {article.title}
                </h1>

                {article.excerpt && (
                  <p className="text-base sm:text-lg leading-relaxed text-[#666560]">
                    {article.excerpt}
                  </p>
                )}

                <div className="pt-4 pb-5 border-t border-b border-[#E5E2DC] flex flex-wrap items-center justify-between gap-4 text-xs text-[#666560]">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1A1A18]">
                      <User className="w-3.5 h-3.5 text-[#9E1B1E]" />
                      {article.author}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      {article.publishedAt}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {article.readTime}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E2DC] bg-white hover:border-[#9E1B1E] text-[#1A1A18] rounded-sm cursor-pointer transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Đã sao chép liên kết</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Chia sẻ bài viết</span>
                      </>
                    )}
                  </button>
                </div>
              </header>

              {/* Cover Image */}
              {article.image && (
                <div className="mb-10 aspect-[16/9] bg-[#F2EFE9] border border-[#E5E2DC] rounded-sm overflow-hidden">
                  <SmartImage
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Rich HTML Body */}
              {article.htmlContent ? (
                <div
                  className="text-[15px] sm:text-base leading-[1.85] text-[#1A1A18] [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-5 [&_ol]:space-y-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#9E1B1E] [&_blockquote]:bg-[#F2EFE9] [&_blockquote]:px-5 [&_blockquote]:py-3 [&_blockquote]:italic [&_blockquote]:text-[#666560] [&_blockquote]:my-6 [&_a]:text-[#9E1B1E] [&_a]:underline [&_img]:w-full [&_img]:rounded-sm [&_img]:border [&_img]:border-[#E5E2DC] [&_img]:my-6"
                  dangerouslySetInnerHTML={{ __html: article.htmlContent }}
                />
              ) : (
                <div className="space-y-5 text-[15px] sm:text-base leading-[1.85] text-[#1A1A18]">
                  {(article.content || []).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              )}

              <div className="mt-12 pt-8 border-t border-[#E5E2DC] flex items-center justify-between">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#1A1A18] hover:text-[#9E1B1E] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại trang chủ</span>
                </Link>
              </div>
            </article>

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <section className="bg-[#F2EFE9] border-t border-[#E5E2DC] py-14 px-4 sm:px-8">
                <div className="max-w-[1320px] mx-auto">
                  <h2 className="text-xl font-bold text-[#1A1A18] mb-6">
                    Bài viết liên quan
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {relatedArticles.map((rel) => {
                      const relSlug = rel.slug || rel.id;
                      return (
                        <Link
                          key={rel.id}
                          to={`/tin-tuc/${relSlug}`}
                          className="group bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] rounded-sm overflow-hidden transition-colors flex flex-col"
                        >
                          <div className="aspect-[16/10] bg-[#ECE8E0] border-b border-[#E5E2DC] overflow-hidden">
                            <SmartImage
                              src={rel.image}
                              alt={rel.title}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="p-5 space-y-2">
                            <p className="text-[11px] font-semibold text-[#9E1B1E] uppercase tracking-wider">
                              {rel.category}
                            </p>
                            <h3 className="text-sm font-bold text-[#1A1A18] group-hover:text-[#9E1B1E] line-clamp-2">
                              {rel.title}
                            </h3>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <FooterSection />
      <FloatingContact />
      <SearchOverlay />
      <CartDrawer />
      <BookingModal />
      <PolicyModal />
      <CustomerModals />
    </div>
    </SmoothScrollProvider>
  );
}

