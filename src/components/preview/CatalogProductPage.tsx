import React, { useState, useEffect } from 'react';
import { Catalog, Product, hasCustomLogo, getBrandInitials } from '../../types/catalog';
import { VisualDimensionIndicator } from './VisualDimensionIndicator';
import { FragranceBadgeList } from './FragranceBadgeList';
import { ColorSwatchList } from './ColorSwatchList';
import { IncludesBadgeList } from './IncludesBadgeList';
import { ProductImageCarousel } from './ProductImageCarousel';
import { ProductDetailModal, ProductDescriptionWithMore } from './ProductDetailModal';
import { getAccessibleTextColor } from '../../lib/colorContrast';
import { MessageCircle, Clock, Sparkles, Edit2, Check } from 'lucide-react';

interface CatalogProductPageProps {
  catalog: Catalog;
  products: Product[];
  pageNumber: number;
  totalPages: number;
  sectionTitle?: string;
  isPrintMode?: boolean;
  onUpdateSectionTitle?: (newTitle: string) => void;
}

export const CatalogProductPage: React.FC<CatalogProductPageProps> = ({
  catalog,
  products,
  pageNumber,
  totalPages,
  sectionTitle = 'Colección de Temporada',
  isPrintMode = false,
  onUpdateSectionTitle,
}) => {
  const { theme, contact } = catalog;
  const { palette } = theme;
  const isDensePage = products.length > 2;
  const cardBg = palette.cardBackground || '#FFFFFF';
  const safePrimary = getAccessibleTextColor(palette.primary, cardBg, palette.textPrimary);
  const safeAccent = getAccessibleTextColor(palette.accent || palette.primary, cardBg, safePrimary);
  const safeBodyText = getAccessibleTextColor(palette.textSecondary, cardBg, palette.textPrimary);
  const safePageMeta = getAccessibleTextColor(palette.textSecondary, palette.background || '#FAF8F5', palette.textPrimary);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(sectionTitle);
  const [selectedProductForModal, setSelectedProductForModal] = useState<Product | null>(null);

  useEffect(() => {
    setTempTitle(sectionTitle);
  }, [sectionTitle]);

  const handleWhatsAppOrder = (product: Product) => {
    if (!contact.whatsapp) return;
    const phone = contact.whatsapp.replace(/[^0-9]/g, '');
    const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
    const priceText = hasDiscount
      ? `${catalog.theme.currencySymbol}${product.price.toLocaleString()} (Precio anterior: ~${catalog.theme.currencySymbol}${product.originalPrice!.toLocaleString()}~, ${Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)}% OFF)`
      : `${catalog.theme.currencySymbol}${product.price.toLocaleString()}`;

    const message = product.isSoldOut
      ? encodeURIComponent(
          `¡Hola! Vi en su catálogo "${catalog.title}" el producto *${product.name}* y veo que figura como Agotado. ¿Tienen fecha estimada de disponibilidad o reposición?`
        )
      : encodeURIComponent(
          `¡Hola! Vi su catálogo "${catalog.title}" y me interesa ordenar el producto: *${product.name}* (Precio: ${priceText}). ¿Tienen disponibilidad?`
        );
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  return (
    <div
      data-dense-page={isDensePage ? 'true' : 'false'}
      className={`catalog-page relative w-full mx-auto flex flex-col justify-between ${
        isDensePage ? 'p-4 sm:p-5 md:p-6' : 'p-4 sm:p-6 md:p-8'
      } ${
        isPrintMode
          ? 'min-h-0 shadow-none rounded-none aspect-[1/1.414] overflow-hidden'
          : 'min-h-0 md:min-h-[960px] lg:min-h-[1060px] overflow-visible shadow-xl rounded-sm'
      } print:shadow-none print:m-0 print:rounded-none print:aspect-[1/1.414] print:overflow-hidden`}
      style={{
        backgroundColor: palette.background,
        color: palette.textPrimary,
      }}
    >
      {/* Page Header */}
      <div
        className={`relative z-10 ${
          isDensePage ? 'pb-2 sm:pb-2.5' : 'pb-2.5 sm:pb-3 md:pb-4'
        } border-b flex items-center justify-between gap-2.5 sm:gap-4`}
        style={{ borderColor: palette.border }}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div
            className={`${
              isDensePage ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-10 h-10 sm:w-12 sm:h-12'
            } rounded-full flex items-center justify-center overflow-hidden border shadow-xs shrink-0`}
            style={{
              borderColor: `${palette.primary}30`,
              backgroundColor: hasCustomLogo(catalog.brandLogo) ? '#ffffff' : `${palette.primary}12`,
            }}
          >
            {hasCustomLogo(catalog.brandLogo) ? (
              <img
                src={catalog.brandLogo!}
                alt={catalog.brandName || 'Marca'}
                crossOrigin="anonymous"
                className="w-full h-full object-contain p-0.5 rounded-full"
              />
            ) : (
              <span
                className="font-serif font-bold text-xs sm:text-sm tracking-wider select-none"
                style={{ color: palette.primary }}
              >
                {getBrandInitials(catalog.brandName)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span
              className="text-[10px] md:text-xs font-semibold tracking-[0.2em] uppercase block truncate"
              style={{ color: palette.secondary }}
              title={`${catalog.brandName} · ${catalog.seasonTag}`}
            >
              {catalog.brandName} · {catalog.seasonTag}
            </span>
            <div className="flex items-center gap-2 mt-0.5 group min-w-0">
              {isEditingTitle && onUpdateSectionTitle && !isPrintMode ? (
                <div className="flex items-center gap-1.5 w-full max-w-xs">
                  <input
                    type="text"
                    value={tempTitle}
                    autoFocus
                    onChange={(e) => setTempTitle(e.target.value)}
                    onBlur={() => {
                      setIsEditingTitle(false);
                      if (tempTitle.trim() && tempTitle !== sectionTitle) {
                        onUpdateSectionTitle(tempTitle.trim());
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setIsEditingTitle(false);
                        if (tempTitle.trim() && tempTitle !== sectionTitle) {
                          onUpdateSectionTitle(tempTitle.trim());
                        }
                      } else if (e.key === 'Escape') {
                        setIsEditingTitle(false);
                        setTempTitle(sectionTitle);
                      }
                    }}
                    className="font-serif text-base sm:text-lg md:text-xl font-normal uppercase tracking-wide px-2 py-0.5 rounded border border-emerald-600 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-xs w-full"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsEditingTitle(false);
                      if (tempTitle.trim() && tempTitle !== sectionTitle) {
                        onUpdateSectionTitle(tempTitle.trim());
                      }
                    }}
                    className="p-1 rounded bg-emerald-700 text-white hover:bg-emerald-800 shrink-0"
                    title="Guardar título"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <h2
                    className={`font-serif ${
                      isDensePage ? 'text-base sm:text-lg md:text-xl' : 'text-lg sm:text-xl md:text-2xl'
                    } font-normal uppercase tracking-wide truncate ${
                      onUpdateSectionTitle && !isPrintMode ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''
                    }`}
                    style={{ color: palette.primary }}
                    onClick={() => {
                      if (onUpdateSectionTitle && !isPrintMode) {
                        setTempTitle(sectionTitle);
                        setIsEditingTitle(true);
                      }
                    }}
                    title={sectionTitle}
                  >
                    {sectionTitle}
                  </h2>
                  {onUpdateSectionTitle && !isPrintMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setTempTitle(sectionTitle);
                        setIsEditingTitle(true);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded transition-all print:hidden shrink-0"
                      title="Editar título de esta sección"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span
            className="text-xs font-mono font-medium whitespace-nowrap block"
            style={{ color: safePageMeta }}
          >
            Pág. {pageNumber} / {totalPages}
          </span>
        </div>
      </div>

      {/* Products Grid (up to 4 products per editorial A4 page in a 2x2 grid) */}
      <div
        className={`relative z-10 my-1 md:my-auto py-1 grid ${
          isPrintMode ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2'
        } print:grid-cols-2 ${
          isDensePage ? 'gap-2.5 sm:gap-3' : 'gap-3 sm:gap-3.5 md:gap-4'
        } items-stretch w-full`}
      >
        {products.map((product) => (
          <article
            key={product.id}
            aria-label={product.name}
            className={`group flex flex-col h-full bg-white/95 ${
              isPrintMode ? '' : 'backdrop-blur-xs'
            } rounded-lg md:rounded-md border ${
              isDensePage ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-4'
            } shadow-2xs hover:shadow-md transition-all`}
            style={{
              borderColor: palette.border,
              backgroundColor: palette.cardBackground,
            }}
          >
            {/* Product Image Carousel with Multi-Image & Lightbox Zoom */}
            <ProductImageCarousel
              product={product}
              paletteBorder={palette.border}
              isPrintMode={isPrintMode}
              className={`w-full ${
                isDensePage
                  ? 'h-[140px] md:h-[126px] mb-1.5'
                  : 'aspect-[4/3] sm:aspect-square md:aspect-[16/10] max-h-[165px] sm:max-h-[185px] mb-2.5'
              }`}
            />

            {/* Title & SKU & Price */}
            <div className="flex flex-col gap-0.5 mb-1.5">
              <div className="flex flex-wrap sm:flex-nowrap items-baseline justify-between gap-1.5 sm:gap-2">
                <h3
                  className={`font-editorial ${
                    isDensePage ? 'text-[15px] sm:text-base' : 'text-base sm:text-lg'
                  } font-semibold leading-snug min-w-0 flex-1`}
                  style={{ color: safePrimary }}
                  title={product.name}
                >
                  {product.name}
                </h3>
                <div className="flex flex-col items-end shrink-0">
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span
                      className="text-xs line-through font-sans tabular-nums leading-none mb-0.5"
                      style={{ color: safeBodyText }}
                    >
                      {catalog.theme.currencySymbol}{product.originalPrice.toLocaleString()}
                    </span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-sans ${
                        isDensePage ? 'text-[15px] sm:text-base' : 'text-base sm:text-lg'
                      } font-bold tabular-nums whitespace-nowrap`}
                      style={{ color: safeAccent }}
                    >
                      {catalog.theme.currencySymbol}
                      {product.price.toLocaleString()}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 leading-none">
                        -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {product.sku && (
                <span
                  className="text-[11px] sm:text-xs font-mono uppercase tracking-wider font-medium"
                  style={{ color: safeBodyText }}
                >
                  Ref: {product.sku}
                </span>
              )}
            </div>

            {/* Short Description with 'Ver más' option */}
            <ProductDescriptionWithMore
              description={product.description}
              product={product}
              textColor={safeBodyText}
              accentColor={safeAccent}
              onOpenModal={setSelectedProductForModal}
              isPrintMode={isPrintMode}
              className={
                isDensePage
                  ? 'text-[13px] leading-[1.45] line-clamp-3'
                  : 'text-sm leading-relaxed line-clamp-3'
              }
            />

            {/* Visual Dimension Indicator (Alto ↕ y Ancho ↔) */}
            {theme.showDimensionsVisual && ((Number(product.heightCm) > 0) || (Number(product.widthCm) > 0)) && (
              <div className={isDensePage ? 'mb-1.5' : 'mb-2'}>
                <VisualDimensionIndicator
                  heightCm={product.heightCm}
                  widthCm={product.widthCm}
                  color={safePrimary}
                  textColor={palette.textPrimary}
                  size={isDensePage ? 'sm' : 'default'}
                />
              </div>
            )}

            {/* Fragrances Badges */}
            {theme.showFragrances && product.fragrances && product.fragrances.length > 0 && (
              <div className={isDensePage ? 'mb-1' : 'mb-1.5'}>
                <FragranceBadgeList
                  fragrances={product.fragrances}
                  color={safePrimary}
                  compact={isDensePage}
                />
              </div>
            )}

            {/* Available Colors Swatches */}
            {theme.showColorSwatches && product.colors && product.colors.length > 0 && (
              <div className={isDensePage ? 'mb-1' : 'mb-1.5'}>
                <ColorSwatchList colors={product.colors} compact={isDensePage} />
              </div>
            )}

            {/* Included Items Badges */}
            {(theme.showIncludes ?? true) && product.includes && product.includes.length > 0 && (
              <div className={isDensePage ? 'mb-1' : 'mb-1.5'}>
                <IncludesBadgeList
                  includes={product.includes}
                  color={safePrimary}
                  compact={isDensePage}
                />
              </div>
            )}

            {/* Extra Specs: Burn Time / Wax Type */}
            {(product.burnTimeHours || product.waxType) && (
              <div
                className={`flex flex-wrap items-center gap-3 text-xs pt-1.5 border-t ${
                  isDensePage ? 'mb-1' : 'mb-1.5'
                }`}
                style={{ borderColor: `${palette.border}90`, color: safeBodyText }}
              >
                {product.burnTimeHours && (
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5" /> ~{product.burnTimeHours}h
                  </span>
                )}
                {product.waxType && (
                  <span className="flex items-center gap-1 font-medium">
                    <Sparkles className="w-3.5 h-3.5" /> {product.waxType}
                  </span>
                )}
              </div>
            )}

            {/* Interactive WhatsApp Order Button (Omitted in PDF print) */}
            {!isPrintMode && contact.whatsapp && (
              <div className={isDensePage ? 'mt-auto pt-2' : 'mt-auto pt-2.5'}>
                <button
                  type="button"
                  onClick={() => handleWhatsAppOrder(product)}
                  className={`w-full py-2 px-3 rounded-md text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs hover:opacity-90 active:scale-98 print:hidden ${
                    product.isSoldOut
                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300'
                      : ''
                  }`}
                  style={
                    product.isSoldOut
                      ? {}
                      : {
                          backgroundColor: safePrimary,
                          color: '#FFFFFF',
                        }
                  }
                >
                  <MessageCircle className={`w-4 h-4 ${product.isSoldOut ? 'text-emerald-700' : ''}`} />
                  <span>{product.isSoldOut ? 'Agotado · Consultar' : 'Pedir por WhatsApp'}</span>
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Page Footer */}
      <div
        className={`relative z-10 ${
          isDensePage ? 'pt-2' : 'pt-3'
        } border-t flex justify-between items-center text-[11px] sm:text-xs tracking-wider uppercase font-medium gap-2`}
        style={{ borderColor: palette.border, color: safePageMeta }}
      >
        <span className="truncate min-w-0">{catalog.brandName}</span>
        <span className="truncate min-w-0 text-center">
          {contact.whatsapp ||
            contact.instagram ||
            (contact.website ? contact.website.replace(/^https?:\/\//, '') : '') ||
            contact.facebook ||
            ''}
        </span>
        <span className="shrink-0 whitespace-nowrap">Página {pageNumber}</span>
      </div>

      {/* Product Detail Modal for full description */}
      {!isPrintMode && selectedProductForModal && (
        <ProductDetailModal
          isOpen={Boolean(selectedProductForModal)}
          onClose={() => setSelectedProductForModal(null)}
          product={selectedProductForModal}
          catalogTitle={catalog.title}
          currencySymbol={catalog.theme.currencySymbol || '$'}
          primaryColor={palette.primary}
          accentColor={palette.accent}
          showDimensionsVisual={theme.showDimensionsVisual}
          showFragrances={theme.showFragrances}
          showColorSwatches={theme.showColorSwatches}
          showIncludes={theme.showIncludes}
          onOrderWhatsApp={handleWhatsAppOrder}
          hasWhatsApp={Boolean(contact.whatsapp)}
        />
      )}
    </div>
  );
};
