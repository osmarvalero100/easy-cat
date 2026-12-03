import React, { useState, useEffect, useMemo } from 'react';
import { Product } from '@/types/catalog';
import { SocialKitPanel } from './SocialKitPanel';
import {
  X,
  Sparkles,
  Wand2,
  Loader2,
  Check,
  AlertCircle,
  Settings,
  RefreshCw,
  ClipboardCheck,
} from 'lucide-react';

export interface CatalogAuditSuggestion {
  productId: string;
  productName: string;
  originalDescription: string;
  originalAttributes: string[];
  severity: 'high' | 'medium' | 'low';
  issues: string[];
  reason: string;
  improvedDescription: string;
  suggestedAttributes: string[];
  suggestedDiscountLabel: string | null;
}

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandName: string;
  seasonTag?: string;
  catalogSlug?: string;
  catalogTitle?: string;
  catalogSubtitle?: string;
  currencySymbol?: string;
  deliveryNotes?: string;
  instagramHandle?: string;
  products?: Product[];
  initialTab?: 'intro' | 'extract' | 'cover' | 'audit' | 'social';
  onApplyIntroText?: (intro: string) => void;
  onAddExtractedProducts?: (products: Partial<Product>[]) => void;
  onApplyCoverImage?: (imageUrl: string) => void;
  onApplyCatalogAudit?: (suggestions: CatalogAuditSuggestion[]) => void;
  onOpenAISettings: () => void;
}

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose,
  brandName,
  seasonTag,
  catalogSlug,
  catalogTitle,
  catalogSubtitle,
  currencySymbol,
  deliveryNotes,
  instagramHandle,
  products = [],
  initialTab = 'cover',
  onApplyIntroText,
  onAddExtractedProducts,
  onApplyCoverImage,
  onApplyCatalogAudit,
  onOpenAISettings,
}) => {
  const [activeTab, setActiveTab] = useState<'intro' | 'extract' | 'cover' | 'audit' | 'social'>(initialTab);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeAIConfig, setActiveAIConfig] = useState<{ provider: string; modelName?: string } | null>(null);
  const [selectedAuditIds, setSelectedAuditIds] = useState<Set<string>>(new Set());

  // Form states
  const [coverIdea, setCoverIdea] = useState('');
  const [isCoverImageLoading, setIsCoverImageLoading] = useState(true);
  const [coverImageError, setCoverImageError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialTab) {
        setActiveTab(initialTab);
      }
      setErrorMsg(null);
      setGeneratedResult(null);
      setSelectedAuditIds(new Set());
      setIsCoverImageLoading(true);
      setCoverImageError(false);

      // Load active AI config
      fetch('/api/ai/settings')
        .then((res) => res.json())
        .then((data) => {
          const active = (data.settings || []).find((s: any) => s.isActive) || data.settings?.[0];
          if (active) {
            setActiveAIConfig({ provider: active.provider, modelName: active.modelName });
          } else {
            setActiveAIConfig(null);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, initialTab]);

  const [introPhilosophy, setIntroPhilosophy] = useState('');
  const [rawTextExtract, setRawTextExtract] = useState('');

  // Result preview
  const [generatedResult, setGeneratedResult] = useState<any>(null);

  const auditStats = useMemo(() => {
    let missingDesc = 0;
    let longDesc = 0;
    let missingAttrs = 0;
    let unlabeledDiscount = 0;

    products.forEach((p) => {
      const desc = (p.description || '').trim();
      const words = desc ? desc.split(/\s+/).length : 0;
      if (!desc) missingDesc++;
      else if (words > 45) longDesc++;
      if (!Array.isArray(p.fragrances) || p.fragrances.length === 0) missingAttrs++;
      if (p.originalPrice && p.originalPrice > p.price && !p.discountLabel) unlabeledDiscount++;
    });

    return {
      total: products.length,
      auditedCount: Math.min(products.length, 35),
      missingDesc,
      longDesc,
      missingAttrs,
      unlabeledDiscount,
    };
  }, [products]);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setGeneratedResult(null);
    setIsCoverImageLoading(true);
    setCoverImageError(false);

    let task = 'cover_image';
    let payload: any = {};

    if (activeTab === 'intro') {
      task = 'intro_text';
      payload = {
        brandName,
        seasonTag,
        philosophy: introPhilosophy,
      };
    } else if (activeTab === 'extract') {
      task = 'batch_extract';
      payload = {
        rawText: rawTextExtract,
      };
    } else if (activeTab === 'cover') {
      task = 'cover_image';
      payload = {
        brandName,
        catalogTitle: seasonTag || brandName,
        seasonTag,
        userIdea: coverIdea.trim(),
        seed: Math.floor(Math.random() * 10000000),
      };
    } else if (activeTab === 'audit') {
      task = 'catalog_audit';
      payload = {
        brandName,
        seasonTag,
        products: products.slice(0, 35).map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          fragrances: p.fragrances,
          waxType: p.waxType,
          colors: p.colors,
          price: p.price,
          originalPrice: p.originalPrice,
          discountLabel: p.discountLabel,
        })),
      };
    }

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, payload }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch (jsonErr) {
        console.error('Failed to parse generate response JSON:', jsonErr);
      }

      if (!res.ok) {
        if (data?.code === 'NO_AI_CONFIGURED') {
          setErrorMsg('No tienes ninguna clave de IA conectada. Configura tu suscripción primero.');
        } else {
          setErrorMsg(data?.error || `Error del servidor (${res.status}): No se pudo procesar la generación con IA.`);
        }
        setIsLoading(false);
        return;
      }

      if (!data?.result) {
        setErrorMsg('El proveedor de IA no devolvió un resultado válido.');
        setIsLoading(false);
        return;
      }

      setGeneratedResult(data.result);
      if (activeTab === 'audit' && Array.isArray(data.result?.suggestions)) {
        setSelectedAuditIds(
          new Set(data.result.suggestions.map((s: CatalogAuditSuggestion) => s.productId))
        );
      }
    } catch (err: any) {
      console.error('AI generation error:', err);
      setErrorMsg(err?.message ? `Error de conexión: ${err.message}` : 'Error de conexión al generar con IA.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (!generatedResult) return;

    if (activeTab === 'intro' && onApplyIntroText) {
      onApplyIntroText(generatedResult.introText);
    } else if (activeTab === 'extract' && onAddExtractedProducts) {
      if (Array.isArray(generatedResult.products)) {
        onAddExtractedProducts(generatedResult.products);
      }
    } else if (activeTab === 'cover' && onApplyCoverImage) {
      if (generatedResult.imageUrl) {
        onApplyCoverImage(generatedResult.imageUrl);
      }
    } else if (activeTab === 'audit' && onApplyCatalogAudit) {
      const allSuggestions: CatalogAuditSuggestion[] = Array.isArray(generatedResult.suggestions)
        ? generatedResult.suggestions
        : [];
      const chosen = allSuggestions.filter((s) => selectedAuditIds.has(s.productId));
      if (chosen.length === 0) return;
      onApplyCatalogAudit(chosen);
    }
    onClose();
  };

  const toggleAuditSelection = (productId: string) => {
    setSelectedAuditIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[85vh] my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-7 sm:px-8 pt-7 sm:pt-8 pb-5 border-b border-stone-200 bg-linear-to-r from-stone-900 via-stone-850 to-stone-800 text-white">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-serif">Asistente Editorial con IA</h2>
              <p className="text-xs text-stone-300 mt-0.5">
                Genera portadas editoriales, manifiestos o extrae productos
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {activeAIConfig && (
              <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-stone-800/90 border border-stone-700 rounded-xl text-xs text-stone-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="font-semibold capitalize text-white">
                  {activeAIConfig.provider === 'gemini'
                    ? 'Gemini'
                    : activeAIConfig.provider === 'openai'
                    ? 'OpenAI'
                    : activeAIConfig.provider === 'anthropic'
                    ? 'Claude'
                    : 'OpenRouter'}
                </span>
                <span className="text-amber-300/80 font-mono text-[11px]">
                  ({activeAIConfig.modelName || 'Predeterminado'})
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenAISettings}
              title="Configurar claves y modelo de IA"
              className="px-3 py-1.5 text-xs text-stone-300 hover:text-white hover:bg-stone-700/60 rounded-xl flex items-center gap-1.5 transition border border-stone-700"
            >
              <Settings className="w-3.5 h-3.5 text-amber-400" />
              <span>Configuración</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-white hover:bg-stone-700/60 rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-stone-200 bg-stone-50 px-7 sm:px-8 pt-4 gap-4 sm:gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setActiveTab('cover');
              setGeneratedResult(null);
            }}
            className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap relative ${
              activeTab === 'cover'
                ? 'text-amber-900 border-b-2 border-amber-900'
                : 'text-stone-400 hover:text-stone-700'
            }`}
          >
            Foto de Portada ✨
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('intro');
              setGeneratedResult(null);
            }}
            className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap relative ${
              activeTab === 'intro'
                ? 'text-amber-900 border-b-2 border-amber-900'
                : 'text-stone-400 hover:text-stone-700'
            }`}
          >
            Manifiesto Editorial
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('extract');
              setGeneratedResult(null);
            }}
            className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap relative ${
              activeTab === 'extract'
                ? 'text-amber-900 border-b-2 border-amber-900'
                : 'text-stone-400 hover:text-stone-700'
            }`}
          >
            Extractor de Productos
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('audit');
              setGeneratedResult(null);
              setErrorMsg(null);
            }}
            className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap relative flex items-center gap-1 ${
              activeTab === 'audit'
                ? 'text-amber-900 border-b-2 border-amber-900'
                : 'text-stone-400 hover:text-stone-700'
            }`}
          >
            <span>Auditoría Editorial</span>
            {products.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-stone-200/80 text-stone-700 font-mono">
                {products.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('social');
              setGeneratedResult(null);
              setErrorMsg(null);
            }}
            className={`pb-3 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap relative ${
              activeTab === 'social'
                ? 'text-amber-900 border-b-2 border-amber-900'
                : 'text-stone-400 hover:text-stone-700'
            }`}
          >
            Kit de Difusión
          </button>
        </div>

        {/* Body */}
        <div className="px-7 sm:px-8 pt-7 pb-7 overflow-y-auto flex-1 space-y-5">
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <span className="block leading-relaxed">{errorMsg}</span>
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={onOpenAISettings}
                    className="inline-flex items-center gap-1 font-bold underline text-amber-900 hover:text-amber-950 transition"
                  >
                    <Settings className="w-3.5 h-3.5 text-amber-700" />
                    <span>Cambiar modelo o editar clave en Configuración de IA →</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cover' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Concepto o Estilo Visual Deseado
                  </label>
                  <span className="text-[11px] text-stone-400">
                    Fotografía Editorial · Alta Gama · 35mm
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={coverIdea}
                  onChange={(e) => setCoverIdea(e.target.value)}
                  placeholder="Ej: Portada editorial de sacos navideños tradicionales con estampados nórdicos en lana gruesa, ambiente festivo acogedor con madera rústica..."
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-900/30 leading-relaxed"
                />
              </div>

              {/* Inspiration Chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Inspiración rápida (haz clic para usar):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '🎄 Festivo & Navidad', idea: 'Bodegón navideño editorial con sacos de lana tradicionales con estampados festivos, ramas de pino natural y ambiente acogedor' },
                    { label: '✨ Minimalismo Editorial', idea: 'Bodegón editorial sobre pedestal de mármol travertino con iluminación natural suave y sombras poéticas estilo Kinfolk' },
                    { label: '🧶 Ropa & Moda Textil', idea: 'Colección de prendas textiles y prendas de autor exhibidas con texturas de lino, madera clara y luz matutina' },
                    { label: '🌿 Botánico & Natural', idea: 'Composición de productos artesanales con elementos botánicos secos, cerámica rústica y textiles nobles' },
                    { label: '🍂 Otoño Acogedor', idea: 'Bodegón cálido en tonos terracota y miel con texturas rústicas, frutos secos y madera envejecida' },
                    { label: '🕯️ Velas & Aromaterapia', idea: 'Velas artesanales con luz suave matutina, texturas de lino y acabados botánicos limpios' },
                  ].map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCoverIdea(chip.idea)}
                      className="px-2.5 py-1 text-[11px] rounded-lg bg-stone-100 hover:bg-amber-100/70 hover:text-amber-900 text-stone-700 border border-stone-200/80 transition cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Context metadata badge */}
              <div className="flex items-center gap-2 text-[11px] text-stone-500 bg-stone-50 px-3 py-2 rounded-lg border border-stone-200/60">
                <span className="font-semibold text-stone-700">Contexto aplicado:</span>
                <span>Marca: <strong className="text-stone-800">{brandName}</strong></span>
                {seasonTag && (
                  <>
                    <span>·</span>
                    <span>Colección: <strong className="text-stone-800">{seasonTag}</strong></span>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === 'intro' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Filosofía o Enfoque de tu Emprendimiento
                </label>
                <textarea
                  rows={3}
                  value={introPhilosophy}
                  onChange={(e) => setIntroPhilosophy(e.target.value)}
                  placeholder="Ej. Crear piezas de autor con calidad superior, diseño atemporal, materiales nobles y pasión por el detalle artesanal."
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-900/30"
                />
              </div>
            </div>
          )}

          {activeTab === 'extract' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Pega aquí tu lista desordenada (WhatsApp, Excel, bloc de notas)
                </label>
                <textarea
                  rows={5}
                  value={rawTextExtract}
                  onChange={(e) => setRawTextExtract(e.target.value)}
                  placeholder="Ej:&#10;1. Saco Navideño Reno Tradicional $120.000 lana tejida talla M&#10;2. Taza Cerámica Artesanal $45.000 terracota vidriada&#10;3. Vela Aromática Vainilla $35.000 12x7cm"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 font-mono focus:outline-none focus:ring-2 focus:ring-amber-900/30"
                />
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="space-y-3">
              <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
                    <ClipboardCheck className="w-4 h-4 text-emerald-700" />
                    <span>Diagnóstico rápido del catálogo ({auditStats.total} productos)</span>
                  </div>
                  {auditStats.total > 35 && (
                    <span className="text-[10px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full font-semibold">
                      Se auditarán los primeros 35
                    </span>
                  )}
                </div>

                {auditStats.total === 0 ? (
                  <p className="text-xs text-stone-500 italic">
                    Agrega al menos un producto al catálogo para ejecutar la auditoría editorial.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2 bg-white rounded-xl border border-stone-200/80 text-center">
                      <div className={`text-sm font-bold ${auditStats.missingDesc > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {auditStats.missingDesc}
                      </div>
                      <div className="text-[10px] text-stone-500">Sin descripción</div>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-stone-200/80 text-center">
                      <div className={`text-sm font-bold ${auditStats.longDesc > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {auditStats.longDesc}
                      </div>
                      <div className="text-[10px] text-stone-500">Texto largo (&gt;45 pal.)</div>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-stone-200/80 text-center">
                      <div className={`text-sm font-bold ${auditStats.missingAttrs > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {auditStats.missingAttrs}
                      </div>
                      <div className="text-[10px] text-stone-500">Sin atributos</div>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-stone-200/80 text-center">
                      <div className={`text-sm font-bold ${auditStats.unlabeledDiscount > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {auditStats.unlabeledDiscount}
                      </div>
                      <div className="text-[10px] text-stone-500">Oferta sin etiqueta</div>
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-stone-500 leading-relaxed">
                  La IA revisará cada producto para unificar el tono de marca, ajustar textos al espacio A4 (máx. 45 palabras) y sugerir atributos faltantes. Podrás aprobar o descartar cada cambio antes de aplicarlo.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'social' && (
            <SocialKitPanel
              brandName={brandName}
              title={catalogTitle}
              subtitle={catalogSubtitle}
              seasonTag={seasonTag}
              shareUrl={
                typeof window !== 'undefined'
                  ? `${window.location.origin}/c/${catalogSlug || 'catalogo'}`
                  : `/c/${catalogSlug || 'catalogo'}`
              }
              currencySymbol={currencySymbol}
              deliveryNotes={deliveryNotes}
              instagramHandle={instagramHandle}
              products={products}
              onOpenAISettings={onOpenAISettings}
            />
          )}

          {/* Generate Button */}
          {activeTab !== 'social' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isLoading || (activeTab === 'audit' && auditStats.total === 0)}
                className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>{activeTab === 'audit' ? 'Auditando catálogo con IA...' : 'Generando con IA...'}</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4 text-amber-400" />
                    <span>
                      {activeTab === 'cover'
                        ? 'Generar Foto de Portada con IA'
                        : activeTab === 'intro'
                        ? 'Redactar Manifiesto Editorial'
                        : activeTab === 'audit'
                        ? 'Auditar y Pulir Catálogo con IA'
                        : 'Estructurar y Extraer Productos'}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Generated Result Display */}
          {activeTab !== 'social' && generatedResult && (
            <div className="p-4 bg-amber-50/60 border border-amber-200/90 rounded-2xl space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-amber-700" />
                  <span>{activeTab === 'audit' ? 'Resultado de Auditoría' : 'Resultado Generado'}</span>
                </span>
                {!(activeTab === 'audit' && (!Array.isArray(generatedResult.suggestions) || generatedResult.suggestions.length === 0)) && (
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={activeTab === 'audit' && selectedAuditIds.size === 0}
                    className="px-3 py-1 bg-amber-900 hover:bg-amber-800 disabled:opacity-40 text-white rounded-lg text-xs font-bold shadow-xs transition cursor-pointer"
                  >
                    {activeTab === 'cover'
                      ? 'Aplicar como Portada'
                      : activeTab === 'audit'
                      ? `Aplicar ${selectedAuditIds.size} ${selectedAuditIds.size === 1 ? 'mejora' : 'mejoras'}`
                      : 'Aplicar al Catálogo'}
                  </button>
                )}
              </div>

              {activeTab === 'cover' && generatedResult.imageUrl && (
                <div className="space-y-3">
                  <div className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-amber-300/80 bg-stone-900 shadow-md flex items-center justify-center">
                    {isCoverImageLoading && !coverImageError && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900/90 text-stone-200 z-10 space-y-2">
                        <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                        <span className="text-xs font-medium text-stone-300">
                          Cargando fotografía editorial...
                        </span>
                        <span className="text-[10px] text-stone-500 font-mono">
                          1200 × 700 px · Alta Resolución
                        </span>
                      </div>
                    )}

                    {coverImageError ? (
                      <div className="flex flex-col items-center justify-center p-6 text-center space-y-2 text-stone-300 z-10">
                        <AlertCircle className="w-6 h-6 text-amber-400" />
                        <p className="text-xs font-semibold text-stone-200">
                          Retraso al conectar con el servidor de renderizado
                        </p>
                        <p className="text-[11px] text-stone-400 max-w-xs">
                          La imagen se está procesando. Puedes reintentar la vista previa o dar clic en "Confirmar y Aplicar Portada".
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCoverImageError(false);
                            setIsCoverImageLoading(true);
                          }}
                          className="mt-1 px-3 py-1 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-lg text-xs font-medium border border-stone-700 transition"
                        >
                          Reintentar carga de vista previa
                        </button>
                      </div>
                    ) : (
                      <img
                        src={generatedResult.imageUrl}
                        alt="Portada generada"
                        referrerPolicy="no-referrer"
                        onLoad={() => setIsCoverImageLoading(false)}
                        onError={() => {
                          setIsCoverImageLoading(false);
                          setCoverImageError(true);
                        }}
                        className={`w-full h-full object-cover object-center transition-opacity duration-300 ${
                          isCoverImageLoading ? 'opacity-0' : 'opacity-100'
                        }`}
                      />
                    )}

                    {!isCoverImageLoading && !coverImageError && generatedResult.engine && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-xs text-[10px] font-mono text-white/90 border border-white/20 z-20">
                        {generatedResult.engine}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 bg-white/80 p-3 rounded-xl border border-amber-200/60">
                    <h4 className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>{generatedResult.conceptTitle || 'Composición Editorial'}</span>
                    </h4>
                    <p className="text-xs text-stone-600 leading-relaxed italic">
                      "{generatedResult.aestheticSummary}"
                    </p>
                  </div>

                  {generatedResult.promptUsed && (
                    <details className="text-[11px] text-stone-500 bg-stone-100/80 p-2.5 rounded-xl cursor-pointer border border-stone-200/60">
                      <summary className="font-semibold text-stone-700 hover:text-stone-900">
                        Ver dirección de arte y prompt fotográfico
                      </summary>
                      <p className="mt-1.5 font-mono text-[10px] text-stone-600 leading-normal select-all bg-white p-2 rounded border border-stone-200">
                        {generatedResult.promptUsed}
                      </p>
                    </details>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Generar otra variación</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleApply}
                      className="px-4 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirmar y Aplicar Portada</span>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'intro' && (
                <p className="font-serif italic text-stone-800 text-sm leading-relaxed">
                  "{generatedResult.introText}"
                </p>
              )}

              {activeTab === 'extract' && Array.isArray(generatedResult.products) && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-stone-700">
                    Se encontraron {generatedResult.products.length} productos listos para añadir:
                  </p>
                  <ul className="text-xs text-stone-600 list-disc list-inside space-y-1">
                    {generatedResult.products.map((p: any, i: number) => (
                      <li key={i}>
                        <span className="font-bold">{p.name}</span> — ${p.price?.toLocaleString()} ({p.heightCm}x{p.widthCm}cm)
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeTab === 'audit' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-amber-200/70">
                    <div className="flex items-center gap-2.5 flex-1">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono ${
                          generatedResult.score >= 85
                            ? 'bg-emerald-100 text-emerald-900'
                            : generatedResult.score >= 60
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {generatedResult.score ?? 80}/100
                      </span>
                      <p className="text-xs text-stone-700 leading-relaxed">
                        {generatedResult.summary}
                      </p>
                    </div>
                  </div>

                  {Array.isArray(generatedResult.suggestions) && generatedResult.suggestions.length > 0 ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-stone-600">
                        <span>
                          Se proponen mejoras para <strong>{generatedResult.suggestions.length}</strong>{' '}
                          {generatedResult.suggestions.length === 1 ? 'producto' : 'productos'}:
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedAuditIds(
                                new Set(
                                  generatedResult.suggestions.map(
                                    (s: CatalogAuditSuggestion) => s.productId
                                  )
                                )
                              )
                            }
                            className="font-semibold text-amber-900 hover:underline cursor-pointer"
                          >
                            Seleccionar todo
                          </button>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() => setSelectedAuditIds(new Set())}
                            className="font-semibold text-stone-500 hover:underline cursor-pointer"
                          >
                            Ninguno
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        {generatedResult.suggestions.map((item: CatalogAuditSuggestion) => {
                          const isChecked = selectedAuditIds.has(item.productId);
                          return (
                            <div
                              key={item.productId}
                              onClick={() => toggleAuditSelection(item.productId)}
                              className={`p-3 rounded-xl border transition cursor-pointer space-y-2 ${
                                isChecked
                                  ? 'bg-white border-amber-400 shadow-2xs'
                                  : 'bg-stone-50/70 border-stone-200 opacity-70'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleAuditSelection(item.productId)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-0.5 rounded border-amber-400 text-amber-900 focus:ring-amber-700"
                                  />
                                  <div>
                                    <div className="text-xs font-bold text-stone-900">
                                      {item.productName}
                                    </div>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {item.issues.map((issue, idx) => (
                                        <span
                                          key={idx}
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                            item.severity === 'high'
                                              ? 'bg-rose-100 text-rose-800'
                                              : item.severity === 'medium'
                                              ? 'bg-amber-100 text-amber-900'
                                              : 'bg-stone-100 text-stone-700'
                                          }`}
                                        >
                                          {issue}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-1.5 text-[11px] pl-6">
                                <div className="text-stone-500">
                                  <span className="font-semibold text-stone-600">Antes: </span>
                                  {item.originalDescription ? (
                                    <span className="line-through">{item.originalDescription}</span>
                                  ) : (
                                    <span className="italic">(Sin descripción)</span>
                                  )}
                                </div>
                                <div className="text-stone-900 bg-emerald-50/70 border border-emerald-200/70 p-2 rounded-lg">
                                  <span className="font-bold text-emerald-900">Propuesta: </span>
                                  <span className="font-serif italic">"{item.improvedDescription}"</span>
                                </div>

                                {item.suggestedAttributes.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="font-semibold text-stone-600">Atributos:</span>
                                    {item.suggestedAttributes.map((attr, idx) => (
                                      <span
                                        key={idx}
                                        className="px-1.5 py-0.5 bg-amber-100/80 text-amber-950 rounded text-[10px] font-medium"
                                      >
                                        {attr}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {item.suggestedDiscountLabel && (
                                  <div className="text-[10px] font-semibold text-rose-700">
                                    Etiqueta de oferta sugerida: "{item.suggestedDiscountLabel}"
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
                      ¡Excelente! Todos los productos del catálogo cumplen con los criterios editoriales A4.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
