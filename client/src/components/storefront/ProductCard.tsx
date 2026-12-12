import React, { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types/cms';
import { useStore } from '../../context/StoreContext';
import {
  computeVariantPrice,
  formatVND,
  getProductStock,
  makeCartItemKey,
} from '../../utils/storeLogic';
import { SmartImage } from '../SmartImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const [selectedStorage, setSelectedStorage] = useState(
    product.storages[0] || '',
  );
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [stockError, setStockError] = useState<string | null>(null);
  const stockQty = getProductStock(product);

  const activeColor = product.colors[selectedColorIdx] ?? {
    name: '',
    hex: '#1A1A18',
    images: [],
  };

  const displayImage =
    activeColor.images && activeColor.images.length > 0
      ? activeColor.images[0]
      : product.image;

  const productUrl = `/san-pham/${product.slug || product.id}`;

  const currentPrice = computeVariantPrice(
    product.price,
    selectedStorage,
    product.storages,
    product.variantPrices,
  );
  const currentOriginalPrice = product.originalPrice
    ? computeVariantPrice(
        product.originalPrice,
        selectedStorage,
        product.storages,
        product.variantOriginalPrices,
      )
    : undefined;

  const handleAddToCart = () => {
    setStockError(null);
    const res = addToCart(
      {
        key: makeCartItemKey(product.id, selectedStorage, activeColor.name),
        productId: product.id,
        name: product.name,
        brand: product.brand,
        image: displayImage,
        storage: selectedStorage,
        colorName: activeColor.name,
        colorHex: activeColor.hex,
        unitPrice: currentPrice,
      },
      true,
    );
    if (!res.ok) {
      setStockError(res.error || 'Số lượng không được vượt quá số lượng tồn kho.');
    }
  };

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] transition-colors duration-200 rounded-sm flex flex-col justify-between"
    >
      <div>
        {/* 4:5 Studio Image Container */}
        <Link
          to={productUrl}
          aria-label={`Xem chi tiết ${product.name}`}
          className="relative block w-full aspect-[4/5] bg-[#F2EFE9] overflow-hidden border-b border-[#E5E2DC] text-left"
        >
          <SmartImage
            src={displayImage}
            alt={product.name}
            fallbackTitle={product.name}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          {product.statusNote && (
            <span className="absolute top-3 left-3 bg-[#F9F8F6]/95 border border-[#E5E2DC] px-2.5 py-1 text-[11px] font-semibold tracking-wider uppercase text-[#1A1A18]">
              {product.statusNote}
            </span>
          )}
        </Link>

        {/* Product Details */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#666560]">
                {product.brand}
              </p>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  stockQty > 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {stockQty > 0 ? `Còn ${stockQty} sp` : 'Hết hàng'}
              </span>
            </div>
            <Link to={productUrl} className="block text-left w-full">
              <h3 className="text-[15px] font-bold leading-snug text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors line-clamp-2 min-h-[2.6em]">
                {product.name}
              </h3>
            </Link>
          </div>

          {/* Storage Selector */}
          {product.storages.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={`Chọn dung lượng cho ${product.name}`}
            >
              {product.storages.map((storage) => {
                const active = selectedStorage === storage;
                return (
                  <button
                    key={storage}
                    type="button"
                    onClick={() => setSelectedStorage(storage)}
                    className={`px-2.5 py-1 text-[11px] font-semibold border rounded-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#1A1A18] bg-[#1A1A18] text-white'
                        : 'border-[#E5E2DC] bg-[#F9F8F6] text-[#666560] hover:border-[#1A1A18] hover:text-[#1A1A18]'
                    }`}
                  >
                    {storage}
                  </button>
                );
              })}
            </div>
          )}

          {/* Color Swatches */}
          {product.colors.length > 0 && (
            <div
              className="flex items-center justify-between gap-2 pt-0.5"
              role="group"
              aria-label={`Chọn màu sắc cho ${product.name}`}
            >
              <div className="flex items-center gap-2">
                {product.colors.map((color, idx) => {
                  const active = idx === selectedColorIdx;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColorIdx(idx)}
                      aria-label={`Màu ${color.name}`}
                      aria-pressed={active}
                      title={color.name}
                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                        active
                          ? 'ring-2 ring-[#9E1B1E] ring-offset-2 border-[#1A1A18] scale-105'
                          : 'border-[#D5D1C8] hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] text-[#666560] truncate max-w-[120px]">
                {activeColor.name}
              </span>
            </div>
          )}
          {(selectedStorage || activeColor.name) && (
            <p className="text-[11px] text-[#666560] truncate">
              Biến thể:{' '}
              <strong className="text-[#1A1A18] font-medium">
                {[selectedStorage, activeColor.name].filter(Boolean).join(' · ')}
              </strong>
            </p>
          )}
        </div>
      </div>

      {/* Price & Add to Cart Footer */}
      <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E5E2DC]/70 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-base font-bold text-[#9E1B1E] tabular-nums">
            {formatVND(currentPrice)}
          </span>
          {currentOriginalPrice && currentOriginalPrice > currentPrice && (
            <span className="text-xs text-[#666560] line-through tabular-nums">
              {formatVND(currentOriginalPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={stockQty <= 0}
          onClick={handleAddToCart}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold tracking-[0.1em] uppercase border border-[#1A1A18] bg-white text-[#1A1A18] hover:bg-[#9E1B1E] hover:border-[#9E1B1E] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 rounded-sm cursor-pointer whitespace-nowrap"
        >
          <ShoppingBag className="w-3.5 h-3.5 stroke-[1.75]" />
          <span>{stockQty > 0 ? 'Thêm vào giỏ' : 'Tạm hết hàng'}</span>
        </button>
        {stockError && (
          <p className="text-[11px] text-red-600 font-medium leading-snug">
            {stockError}
          </p>
        )}
      </div>
    </article>
  );
}
