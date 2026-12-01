'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, MessageCircle, Tag } from 'lucide-react';
import { Product } from '@/types/catalog';
import { VisualDimensionIndicator } from './VisualDimensionIndicator';
import { FragranceBadgeList } from './FragranceBadgeList';
import { ColorSwatchList } from './ColorSwatchList';
import { IncludesBadgeList } from './IncludesBadgeList';
import { getAccessibleTextColor } from '../../lib/colorContrast';

export interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  catalogTitle?: string;
  currencySymbol?: string;
  primaryColor?: string;
  accentColor?: string;
  showDimensionsVisual?: boolean;
  showFragrances?: boolean;
  showColorSwatches?: boolean;
  showIncludes?: boolean;
  onOrderWhatsApp?: (product: Product) => void;
  hasWhatsApp?: boolean;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  isOpen,
  onClose,
  product,
  catalogTitle = 'Catálogo',
  currencySymbol = '$',
  primaryColor = '#1C1917',
  accentColor = '#B45309',
  showDimensionsVisual = true,
  showFragrances = true,
  showColorSwatches = true,
  showIncludes = true,
  onOrderWhatsApp,
  hasWhatsApp = true,
}) => {
  const [mounted, setMounted] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset active image when product changes
  useEffect(() => {
    setActiveImageIndex(0);
  }, [product?.id]);

  // Handle keyboard ESC and lock background scroll
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen || !product) {
    return null;
  }

  const allImages = Array.from(
    new Set([product.image, ...(product.images || [])].filter(Boolean) as string[])
  );
  const currentImage = allImages[activeImageIndex] || allImages[0] || '';

  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/60 backdrop-blur-xs transition-opacity duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col transition-all duration-200 transform scale-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between p-4 sm:p-5 border-b border-stone-100 bg-stone-50/70">
          <div className="min-w-0 flex-1 pr-3">
            {product.sku && (
              <span className="text-xs font-mono tracking-wider uppercase text-stone-600 block mb-0.5">
                Ref: {product.sku}
              </span>
            )}
            <h3
              className="font-editorial text-xl sm:text-2xl font-bold leading-snug"
              style={{ color: getAccessibleTextColor(primaryColor, '#FAFAFA', '#1C1917') }}
            >
              {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors shrink-0"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* Main Image & Gallery thumbnails */}
          {allImages.length > 0 && (
            <div className="space-y-2">
              <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-xl overflow-hidden bg-stone-100 border border-stone-200/80 flex items-center justify-center">
                <img
                  src={currentImage}
                  alt={product.name}
                  crossOrigin="anonymous"
                  className="w-full h-full object-contain"
                />
                {product.isSoldOut && (
                  <div className="absolute top-2 right-2 bg-stone-900/85 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md backdrop-blur-xs">
                    Agotado
                  </div>
                )}
              </div>

              {/* Thumbnails strip if multiple images */}
              {allImages.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {allImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                        idx === activeImageIndex
                          ? 'border-emerald-600 ring-2 ring-emerald-600/30 shadow-xs'
                          : 'border-stone-200 hover:border-stone-400 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} miniatura ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Price & Discount */}
          <div className="flex items-baseline gap-2.5 pb-3 border-b border-stone-100">
            <span
              className="font-sans text-2xl sm:text-[26px] font-bold tabular-nums"
              style={{ color: getAccessibleTextColor(accentColor || primaryColor, '#FFFFFF', primaryColor) }}
            >
              {currencySymbol}
              {product.price.toLocaleString()}
            </span>
            {hasDiscount && (
              <>
                <span className="text-sm line-through text-stone-500 font-sans tabular-nums">
                  {currencySymbol}
                  {product.originalPrice!.toLocaleString()}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  -{discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          {/* Full Description */}
          {product.description && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Descripción Completa
              </span>
              <div className="text-sm sm:text-base text-stone-800 leading-relaxed whitespace-pre-line bg-stone-50/80 p-3.5 rounded-xl border border-stone-200/70">
                {product.description}
              </div>
            </div>
          )}

          {/* Dimensions visual indicator */}
          {showDimensionsVisual &&
            (Number(product.heightCm) > 0 || Number(product.widthCm) > 0) && (
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                  Dimensiones
                </span>
                <VisualDimensionIndicator
                  heightCm={product.heightCm}
                  widthCm={product.widthCm}
                  color={primaryColor}
                />
              </div>
            )}

          {/* Fragrances / Highlights */}
          {showFragrances && product.fragrances && product.fragrances.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Notas y Atributos
              </span>
              <FragranceBadgeList
                fragrances={product.fragrances}
                color={primaryColor}
              />
            </div>
          )}

          {/* Colors */}
          {showColorSwatches && product.colors && product.colors.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Colores Disponibles
              </span>
              <ColorSwatchList colors={product.colors} />
            </div>
          )}

          {/* Includes */}
          {showIncludes && product.includes && product.includes.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 block">
                Incluye
              </span>
              <IncludesBadgeList
                includes={product.includes}
                color={primaryColor}
              />
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-stone-100 bg-stone-50/80 flex flex-col sm:flex-row items-center gap-2">
          {hasWhatsApp && onOrderWhatsApp && (
            <button
              type="button"
              onClick={() => {
                onOrderWhatsApp(product);
              }}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-emerald-200" />
              <span>{product.isSoldOut ? 'Agotado · Consultar' : 'Pedir por WhatsApp'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto py-2.5 px-4 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 font-medium text-sm transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export interface ProductDescriptionWithMoreProps {
  description?: string;
  product: Product;
  textColor?: string;
  accentColor?: string;
  onOpenModal: (product: Product) => void;
  isPrintMode?: boolean;
  className?: string;
}

export const ProductDescriptionWithMore: React.FC<ProductDescriptionWithMoreProps> = ({
  description,
  product,
  textColor,
  accentColor,
  onOpenModal,
  isPrintMode = false,
  className = 'text-[13px] sm:text-sm leading-relaxed line-clamp-3',
}) => {
  const [isClamped, setIsClamped] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const checkClamped = () => {
      const hasOverflow = el.scrollHeight > el.clientHeight + 1;
      setIsClamped(hasOverflow || (Boolean(description) && (description?.length || 0) > 130));
    };
    checkClamped();
    window.addEventListener('resize', checkClamped);
    return () => window.removeEventListener('resize', checkClamped);
  }, [description]);

  if (!description) return null;

  return (
    <div className="mb-1.5">
      <p
        ref={textRef}
        onClick={(e) => {
          if (!isPrintMode && isClamped) {
            e.stopPropagation();
            onOpenModal(product);
          }
        }}
        className={`${className} ${
          !isPrintMode && isClamped ? 'cursor-pointer hover:opacity-100 transition-opacity' : ''
        }`}
        style={textColor ? { color: textColor } : undefined}
        title={isClamped ? 'Clic para ver descripción completa' : description}
      >
        {description}
      </p>
      {!isPrintMode && isClamped && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenModal(product);
          }}
          className="text-xs font-semibold underline underline-offset-2 transition-opacity hover:opacity-80 mt-0.5 inline-flex items-center gap-0.5 cursor-pointer print:hidden"
          style={accentColor ? { color: getAccessibleTextColor(accentColor, '#FFFFFF', '#1C1917') } : undefined}
        >
          Ver más
        </button>
      )}
    </div>
  );
};
