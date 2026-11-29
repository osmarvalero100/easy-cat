'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, ZoomIn, Image as ImageIcon } from 'lucide-react';

export interface ProductImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  productSku?: string;
  productPrice?: string;
  images: string[];
  initialIndex?: number;
}

export const ProductImageModal: React.FC<ProductImageModalProps> = ({
  isOpen,
  onClose,
  productName,
  productSku,
  productPrice,
  images,
  initialIndex = 0,
}) => {
  const [mounted, setMounted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.max(0, Math.min(initialIndex, images.length - 1)));
    }
  }, [isOpen, initialIndex, images.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  }, [images.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  }, [images.length]);

  // Keyboard navigation: Escape to close, Left/Right arrows to navigate
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext]);

  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, [isOpen]);

  if (!mounted || !isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex] || images[0];

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex flex-col justify-between bg-black/95 backdrop-blur-md text-white select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Top Bar: Title, SKU, Counter & Close Button */}
      <div
        className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-gradient-to-b from-black/80 to-transparent shrink-0 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col min-w-0 pr-4">
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-serif font-semibold text-stone-100 truncate">
              {productName}
            </h3>
            {productSku && (
              <span className="px-2 py-0.5 rounded bg-white/10 text-stone-300 font-mono text-[10px] sm:text-xs">
                {productSku}
              </span>
            )}
            {productPrice && (
              <span className="text-amber-400 font-mono text-xs sm:text-sm font-bold">
                {productPrice}
              </span>
            )}
          </div>
          <span className="text-[11px] text-stone-400">
            Fotografía {currentIndex + 1} de {images.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white transition-colors cursor-pointer shrink-0"
          title="Cerrar vista ampliada (Esc)"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Image Area with Left / Right Navigation */}
      <div
        className="relative flex-1 flex items-center justify-center p-2 sm:p-6 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Previous Button */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-2 sm:left-6 z-20 p-2.5 sm:p-3.5 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/10 backdrop-blur-md shadow-xl transition-all hover:scale-105 cursor-pointer"
            title="Anterior fotografía (←)"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        )}

        {/* Large Image */}
        <div className="relative max-w-full max-h-full flex items-center justify-center overflow-hidden">
          <img
            key={currentImage}
            src={currentImage}
            alt={`${productName} - Vista ${currentIndex + 1}`}
            className="max-h-[68vh] sm:max-h-[75vh] max-w-[92vw] object-contain rounded-lg shadow-2xl transition-all duration-300"
          />
        </div>

        {/* Next Button */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={handleNext}
            className="absolute right-2 sm:right-6 z-20 p-2.5 sm:p-3.5 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/10 backdrop-blur-md shadow-xl transition-all hover:scale-105 cursor-pointer"
            title="Siguiente fotografía (→)"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        )}
      </div>

      {/* Bottom Bar: Thumbnails Strip */}
      <div
        className="px-4 sm:px-6 py-3 bg-gradient-to-t from-black/90 via-black/70 to-transparent shrink-0 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 ? (
          <div className="flex items-center justify-center gap-2 overflow-x-auto py-1 max-w-2xl mx-auto scrollbar-thin">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`relative aspect-square w-12 h-12 sm:w-16 sm:h-16 rounded-md overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                  currentIndex === idx
                    ? 'border-amber-400 ring-2 ring-amber-400/50 scale-105 opacity-100'
                    : 'border-white/20 hover:border-white/60 opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={img}
                  alt={`Miniatura ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center text-[11px] text-stone-500 py-1">
            Usa la tecla Esc para volver al catálogo
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
