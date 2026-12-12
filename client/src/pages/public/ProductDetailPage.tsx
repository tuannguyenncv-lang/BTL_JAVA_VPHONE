import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiGetProductBySlug } from '../../api';
import type { Product } from '../../types/cms';
import {
  computeVariantPrice,
  formatVND,
  getProductStock,
  makeCartItemKey,
} from '../../utils/storeLogic';
import { StorefrontHeader } from '../../components/storefront/StorefrontHeader';
import { FooterSection } from '../../components/storefront/FooterSection';
import { FloatingContact } from '../../components/storefront/FloatingContact';
import { SearchOverlay } from '../../components/storefront/SearchOverlay';
import { CartDrawer } from '../../components/storefront/CartDrawer';
import { BookingModal, PolicyModal } from '../../components/storefront/StorefrontModals';
import { CustomerModals } from '../../components/storefront/CustomerModals';
import { ProductCard } from '../../components/storefront/ProductCard';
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

const CATEGORY_LABELS: Record<string, string> = {
  iphone: 'Apple iPhone',
  samsung: 'Samsung Galaxy',
  android: 'Xiaomi & Flagship',
  accessories: 'Phụ kiện công nghệ',
};

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { cmsState, cart, addToCart, setIsBookingOpen, isAnyModalOpen } = useStore();

  const cachedProduct = cmsState.products.find(
    (p) => p.slug === slug || p.id === slug,
  );
  const [product, setProduct] = useState<Product | null>(cachedProduct || null);
  const [isLoading, setIsLoading] = useState(!cachedProduct);
  const [notFound, setNotFound] = useState(false);

  const [selectedStorage, setSelectedStorage] = useState('');
  const [colorIdx, setColorIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [stockNotice, setStockNotice] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!slug) return;
    let active = true;
    setIsLoading(!cachedProduct);
    setNotFound(false);

    apiGetProductBySlug(slug).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setProduct(res.data);
        setNotFound(false);
      } else if (!cachedProduct) {
        setNotFound(true);
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (product) {
      setSelectedStorage(product.storages?.[0] || '');
      setColorIdx(0);
      setActiveImageIdx(0);
    }
  }, [product?.id]);

  // Dynamic SEO tags
  useEffect(() => {
    if (!product) return;
    const prevTitle = document.title;
    document.title = `${product.name} | VPhone Flagship Boutique`;
    const metaDesc = product.description || `${product.name} chính hãng tại VPhone Boutique.`;
    setMetaTag('meta[name="description"]', 'name', 'description', metaDesc);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', product.name);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', metaDesc);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'product');
    if (product.image) {
      setMetaTag('meta[property="og:image"]', 'property', 'og:image', product.image);
    }

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}/san-pham/${product.slug || product.id}`;

    return () => {
      document.title = prevTitle;
    };
  }, [product]);

  const activeColor = product?.colors?.[colorIdx] ?? {
    name: '',
    hex: '#1A1A18',
    images: [],
  };

  // Build active photo album: prioritize selected color's album if available, else general product gallery
  const albumImages = useMemo(() => {
    if (!product) return [];
    const colorImgs = (activeColor.images || []).filter(Boolean);
    if (colorImgs.length > 0) {
      return colorImgs;
    }
    const baseImgs = [product.image, ...(product.gallery || [])].filter(Boolean);
    return Array.from(new Set(baseImgs));
  }, [product, activeColor]);

  const currentMainImage = albumImages[activeImageIdx] || albumImages[0] || product?.image || '';

  const activeStorage = selectedStorage || product?.storages?.[0] || '';
  const price = product
    ? computeVariantPrice(
      product.price,
      activeStorage,
      product.storages || [],
      product.variantPrices,
    )
    : 0;
  const originalPrice =
    product && product.originalPrice
      ? computeVariantPrice(
        product.originalPrice,
        activeStorage,
        product.storages || [],
        product.variantOriginalPrices,
      )
      : undefined;

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return cmsState.products
      .filter((p) => p.isVisible && p.id !== product.id && p.category === product.category)
      .slice(0, 4);
  }, [cmsState.products, product]);

  const stockQty = getProductStock(product);
  const inCartForProduct = product
    ? cart.filter((c) => c.productId === product.id).reduce((s, c) => s + c.quantity, 0)
    : 0;

  const handleSelectColor = (idx: number) => {
    setColorIdx(idx);
    setActiveImageIdx(0);
  };

  const handleIncreaseQty = () => {
    if (!product) return;
    if (stockQty <= 0) {
      setStockNotice('Sản phẩm hiện đã hết hàng.');
      return;
    }
    if (inCartForProduct + quantity + 1 > stockQty) {
      setStockNotice(
        `Số lượng không được vượt quá số lượng tồn kho (còn ${stockQty} sản phẩm${inCartForProduct > 0 ? `, trong giỏ đã có ${inCartForProduct}` : ''
        }).`,
      );
      return;
    }
    setStockNotice(null);
    setQuantity((q) => q + 1);
  };

  const handleDecreaseQty = () => {
    setStockNotice(null);
    setQuantity((q) => Math.max(1, q - 1));
  };

  const handleAddToCart = () => {
    if (!product) return;
    setStockNotice(null);
    const res = addToCart(
      {
        key: makeCartItemKey(product.id, activeStorage, activeColor.name),
        productId: product.id,
        name: product.name,
        brand: product.brand,
        image: currentMainImage,
        storage: activeStorage,
        colorName: activeColor.name,
        colorHex: activeColor.hex,
        unitPrice: price,
      },
      true,
      quantity,
    );
    if (!res.ok) {
      setStockNotice(res.error || 'Số lượng không được vượt quá số lượng tồn kho.');
    }
  };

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
            <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-20 text-center text-sm text-[#666560]">
              Đang tải thông tin sản phẩm...
            </div>
          ) : notFound || !product ? (
            <div className="max-w-2xl mx-auto px-4 sm:px-8 py-24 text-center space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E1B1E]">
                404 — Không tìm thấy sản phẩm
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A18]">
                Sản phẩm không tồn tại hoặc đã ngừng kinh doanh
              </h1>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] text-white hover:bg-[#7A1215] rounded-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại cửa hàng</span>
              </Link>
            </div>
          ) : (
            <div className="max-w-[1320px] mx-auto px-4 sm:px-8 pt-8 pb-20">
              {/* Breadcrumb */}
              <nav
                aria-label="Breadcrumb"
                className="mb-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#666560]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Link to="/" className="hover:text-[#9E1B1E] transition-colors">
                    Trang chủ
                  </Link>
                  <span>/</span>
                  <Link to="/#catalog" className="hover:text-[#9E1B1E] transition-colors">
                    {CATEGORY_LABELS[product.category] || product.category}
                  </Link>
                  <span>/</span>
                  <span className="text-[#1A1A18] font-medium truncate max-w-xs">
                    {product.name}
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
                      <span>Đã sao chép link</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Chia sẻ sản phẩm</span>
                    </>
                  )}
                </button>
              </nav>

              {/* Main 2-Column Showcase */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                {/* Left Column: Variant Photo Album */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="relative aspect-[4/5] bg-[#F2EFE9] border border-[#E5E2DC] rounded-sm overflow-hidden">
                    <SmartImage
                      src={currentMainImage}
                      alt={`${product.name}${activeColor.name ? ` — ${activeColor.name}` : ''}`}
                      className="w-full h-full object-cover transition-all duration-300"
                    />
                    {product.statusNote && (
                      <span className="absolute top-4 left-4 bg-[#F9F8F6]/95 border border-[#E5E2DC] px-3 py-1 text-xs font-semibold tracking-wider uppercase text-[#1A1A18]">
                        {product.statusNote}
                      </span>
                    )}
                    {activeColor.name && (
                      <span className="absolute bottom-4 left-4 bg-[#1A1A18]/85 text-white px-3 py-1.5 text-xs font-medium rounded-sm inline-flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full border border-white/60"
                          style={{ backgroundColor: activeColor.hex }}
                        />
                        <span>{activeColor.name}</span>
                      </span>
                    )}
                  </div>

                  {/* Thumbnail Strip */}
                  {albumImages.length > 1 && (
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {albumImages.map((imgUrl, idx) => {
                        const isActive = idx === activeImageIdx;
                        return (
                          <button
                            key={`${imgUrl}-${idx}`}
                            type="button"
                            onClick={() => setActiveImageIdx(idx)}
                            aria-label={`Xem ảnh ${idx + 1}`}
                            className={`w-20 h-24 shrink-0 rounded-sm overflow-hidden border transition-all cursor-pointer bg-[#F2EFE9] ${isActive
                                ? 'border-[#9E1B1E] ring-2 ring-[#9E1B1E]/25'
                                : 'border-[#E5E2DC] opacity-75 hover:opacity-100'
                              }`}
                          >
                            <SmartImage
                              src={imgUrl}
                              alt={`${product.name} ảnh ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right Column: Info, Variants & CTA */}
                <div className="lg:col-span-6 bg-white border border-[#E5E2DC] rounded-sm p-6 sm:p-8 space-y-6">
                  <div className="space-y-2 border-b border-[#E5E2DC] pb-5">
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9E1B1E]">
                      {product.brand}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-[#1A1A18]">
                      {product.name}
                    </h1>
                    {product.description && (
                      <p className="text-sm leading-relaxed text-[#666560] pt-1">
                        {product.description}
                      </p>
                    )}
                  </div>

                  {/* Price & Stock */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-bold text-[#9E1B1E] tabular-nums">
                        {formatVND(price)}
                      </span>
                      {originalPrice && originalPrice > price && (
                        <span className="text-base text-[#666560] line-through tabular-nums">
                          {formatVND(originalPrice)}
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-3 py-1 text-xs font-semibold rounded-sm border ${stockQty > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                    >
                      {stockQty > 0 ? `Còn ${stockQty} sản phẩm` : 'Tạm hết hàng'}
                    </span>
                  </div>

                  {/* Storage Selector */}
                  {product.storages && product.storages.length > 0 && (
                    <div className="space-y-2.5">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                        Phiên bản dung lượng
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {product.storages.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSelectedStorage(s)}
                            className={`px-4 py-2.5 text-xs font-semibold border rounded-sm cursor-pointer transition-colors ${activeStorage === s
                                ? 'border-[#1A1A18] bg-[#1A1A18] text-white'
                                : 'border-[#E5E2DC] bg-[#F9F8F6] text-[#1A1A18] hover:border-[#1A1A18]'
                              }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Color Selector (Switches Album Images!) */}
                  {product.colors && product.colors.length > 0 && (
                    <div className="space-y-2.5">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                        Màu sắc: <strong className="font-bold text-[#9E1B1E]">{activeColor.name}</strong>
                        {activeColor.images && activeColor.images.length > 0 && (
                          <span className="ml-2 text-[11px] font-normal text-[#666560]">
                            ({activeColor.images.length} ảnh thực tế)
                          </span>
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        {product.colors.map((c, idx) => (
                          <button
                            key={`${c.name}-${idx}`}
                            type="button"
                            onClick={() => handleSelectColor(idx)}
                            aria-label={`Chọn màu ${c.name}`}
                            className={`inline-flex items-center gap-2 px-3 py-2 border rounded-sm text-xs font-medium cursor-pointer transition-all ${idx === colorIdx
                                ? 'border-[#9E1B1E] bg-[#9E1B1E]/5 text-[#9E1B1E] font-semibold'
                                : 'border-[#E5E2DC] bg-white text-[#1A1A18] hover:border-[#1A1A18]'
                              }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span>{c.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quantity & Action Buttons */}
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                        Số lượng:
                      </span>
                      <div className="inline-flex items-center border border-[#E5E2DC] bg-white rounded-sm">
                        <button
                          type="button"
                          onClick={handleDecreaseQty}
                          aria-label="Giảm số lượng"
                          className="p-2.5 text-[#1A1A18] hover:bg-[#F2EFE9] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-4 text-sm font-bold tabular-nums min-w-[40px] text-center">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={handleIncreaseQty}
                          aria-label="Tăng số lượng"
                          className="p-2.5 text-[#1A1A18] hover:bg-[#F2EFE9] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-xs text-[#666560]">
                        (Tồn kho: <strong className="text-[#1A1A18]">{stockQty}</strong>)
                      </span>
                    </div>

                    {stockNotice && (
                      <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm">
                        {stockNotice}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        disabled={stockQty <= 0}
                        onClick={handleAddToCart}
                        className="flex-1 py-4 px-6 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-[0.14em] rounded-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>{stockQty > 0 ? 'Thêm vào giỏ hàng' : 'Tạm hết hàng'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsBookingOpen(true)}
                        className="py-4 px-5 border border-[#1A1A18] text-[#1A1A18] hover:bg-[#1A1A18] hover:text-white text-xs font-semibold uppercase tracking-[0.12em] rounded-sm cursor-pointer transition-colors"
                      >
                        Đặt lịch xem máy
                      </button>
                    </div>
                  </div>

                  {/* Guarantees */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E5E2DC] text-xs text-[#666560]">
                    <span className="inline-flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#9E1B1E] shrink-0" />
                      Bảo hành 12 tháng VIP
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#9E1B1E] shrink-0" />
                      Giao hỏa tốc 2H
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9E1B1E] shrink-0" />
                      Nguyên seal chính hãng
                    </span>
                  </div>

                  {/* Specs Table */}
                  {product.specs && product.specs.length > 0 && (
                    <div className="pt-4 border-t border-[#E5E2DC] space-y-3">
                      <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1A1A18]">
                        Thông số kỹ thuật nổi bật
                      </h2>
                      <div className="border border-[#E5E2DC] rounded-sm divide-y divide-[#E5E2DC] text-xs">
                        {product.specs.map((sp, i) => (
                          <div key={i} className="grid grid-cols-12 px-4 py-2.5 bg-white odd:bg-[#F9F8F6]">
                            <span className="col-span-5 text-[#666560] font-medium">{sp.label}</span>
                            <span className="col-span-7 text-[#1A1A18] font-semibold">{sp.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Rich HTML Detailed Article / Description */}
              {(product.htmlDescription || product.description) && (
                <section className="mt-14 bg-white border border-[#E5E2DC] rounded-sm p-6 sm:p-10">
                  <div className="border-b border-[#E5E2DC] pb-4 mb-6">
                    <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                      Bài viết đánh giá &amp; Mô tả chi tiết
                    </p>
                    <h2 className="text-2xl font-bold text-[#1A1A18] mt-1">
                      Tìm hiểu chi tiết về {product.name}
                    </h2>
                  </div>

                  {product.htmlDescription ? (
                    <div
                      className="max-w-4xl text-[15px] sm:text-base leading-[1.85] text-[#1A1A18] [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_blockquote]:border-l-4 [&_blockquote]:border-[#9E1B1E] [&_blockquote]:bg-[#F2EFE9] [&_blockquote]:px-5 [&_blockquote]:py-3 [&_blockquote]:italic [&_blockquote]:my-5 [&_a]:text-[#9E1B1E] [&_a]:underline [&_img]:max-w-full [&_img]:rounded-sm [&_img]:border [&_img]:border-[#E5E2DC] [&_img]:my-5"
                      dangerouslySetInnerHTML={{ __html: product.htmlDescription }}
                    />
                  ) : (
                    <p className="max-w-4xl text-[15px] leading-relaxed text-[#1A1A18]">
                      {product.description}
                    </p>
                  )}
                </section>
              )}

              {/* Related Products */}
              {relatedProducts.length > 0 && (
                <section className="mt-16">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-[#1A1A18]">
                      Sản phẩm cùng danh mục
                    </h2>
                    <Link
                      to="/#catalog"
                      className="text-xs font-semibold uppercase tracking-wider text-[#9E1B1E] hover:underline"
                    >
                      Xem tất cả
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {relatedProducts.map((rel) => (
                      <ProductCard key={rel.id} product={rel} />
                    ))}
                  </div>
                </section>
              )}
            </div>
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

