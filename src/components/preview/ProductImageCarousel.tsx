'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { Product, getProductImages } from '../../types/catalog';
import { ProductImageModal } from './ProductImageModal';

export interface ProductImageCarouselProps {
  product: Product;
  paletteBorder?: string;
  isPrintMode?: boolean;
  className?: string;
}

export const ProductImageCarousel: React.FC<ProductImageCarouselProps> = ({
  product,
  paletteBorder,
  isPrintMode = false,
  className = '',
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const images = getProductImages(product);
  const totalImages = images.length;
  const currentImage = images[currentIdx] || images[0] || 'https://images.unsplash.com/photo-1570823635306-250abb06d4b3?auto=format&fit=crop&w=600&q=80';

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIdx((prev) => (prev > 0 ? prev - 1 : totalImages - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIdx((prev) => (prev < totalImages - 1 ? prev + 1 : 0));
  };

  const handleOpenZoom = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsModalOpen(true);
  };

  return (
    <>
      <div
        className={`product-card-img-container group/img relative aspect-square w-full overflow-hidden rounded-md md:rounded-sm bg-stone-100 border shrink-0 ${className}`}
        style={{ borderColor: paletteBorder }}
      >
        {/* Main Product Image */}
        <img
          key={currentImage}
          src={currentImage}
          alt={product.name}
          crossOrigin="anonymous"
          className={`w-full h-full object-cover object-center group-hover/img:scale-103 transition-transform duration-500 ${
            product.isSoldOut ? 'opacity-80 grayscale-20' : ''
          }`}
        />

        {/* Sold out overlay & badge */}
        {product.isSoldOut && (
          <>
            <div className="absolute inset-0 bg-stone-900/20 pointer-events-none" />
            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-stone-900/95 text-white shadow-md z-20 flex items-center gap-1.5 backdrop-blur-xs border border-white/20">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              Agotado
            </span>
          </>
        )}

        {/* Discount / Promotional Badge */}
        {product.originalPrice && product.originalPrice > product.price && !product.isSoldOut && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white shadow-md z-10">
            {product.discountLabel || `-${Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF`}
          </span>
        )}
        {product.originalPrice && product.originalPrice > product.price && product.isSoldOut && (
          <span className="absolute top-10 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-rose-600/90 text-white shadow-md z-10">
            {product.discountLabel || `-${Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF`}
          </span>
        )}

        {/* Seasonal / Special Edition Badge */}
        {product.isSeasonalSpecial && (
          <span
            className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-xs z-10 bg-stone-900 text-white"
          >
            Edición Especial
          </span>
        )}

        {/* Interactive Controls (Hidden in Print Mode) */}
        {!isPrintMode && (
          <>
            {/* Zoom / Expand Button */}
            <button
              type="button"
              onClick={handleOpenZoom}
              className="print:hidden absolute bottom-2.5 right-2.5 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white opacity-0 group-hover/img:opacity-100 transition-all duration-200 z-20 hover:scale-110 shadow-md backdrop-blur-xs cursor-pointer"
              title="Ampliar fotografía (Ver en grande)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            {/* Next / Previous Chevrons if multiple images */}
            {totalImages > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  className="print:hidden absolute left-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/50 hover:bg-black/80 text-white opacity-0 group-hover/img:opacity-100 transition-all duration-200 z-20 hover:scale-110 shadow-md backdrop-blur-xs cursor-pointer"
                  title="Foto anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="print:hidden absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/50 hover:bg-black/80 text-white opacity-0 group-hover/img:opacity-100 transition-all duration-200 z-20 hover:scale-110 shadow-md backdrop-blur-xs cursor-pointer"
                  title="Siguiente foto"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Dots / Page Indicator */}
                <div className="print:hidden absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur-xs z-20 shadow-xs pointer-events-none">
                  {images.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        currentIdx === idx ? 'w-3 bg-white' : 'w-1.5 bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Lightbox / Zoom Modal */}
      {!isPrintMode && isModalOpen && (
        <ProductImageModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          productName={product.name}
          productSku={product.sku}
          productPrice={
            product.price
              ? `${product.currency || '$'}${product.price.toLocaleString('es-CO')}`
              : undefined
          }
          images={images}
          initialIndex={currentIdx}
        />
      )}
    </>
  );
};
