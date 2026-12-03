import React, { useState, useMemo } from 'react';
import { Product } from '@/types/catalog';
import {
  Wand2,
  Loader2,
  Copy,
  Check,
  MessageCircle,
  Share2,
  Megaphone,
  AlertCircle,
  Settings,
  RefreshCw,
} from 'lucide-react';

type DiffusionTone = 'cercano' | 'lujo' | 'promocional' | 'festivo';

interface SocialKitResult {
  whatsappBroadcast: string;
  whatsappStatusShort: string;
  instagramCaption: string;
  hashtags: string[];
}

interface SocialKitPanelProps {
  brandName: string;
  title?: string;
  subtitle?: string;
  seasonTag?: string;
  shareUrl: string;
  currencySymbol?: string;
  deliveryNotes?: string;
  instagramHandle?: string;
  products?: Product[];
  onOpenAISettings?: () => void;
}

const TONE_OPTIONS: { key: DiffusionTone; label: string }[] = [
  { key: 'cercano', label: 'Cercano & Artesanal' },
  { key: 'lujo', label: 'Editorial & Lujo' },
  { key: 'promocional', label: 'Oferta & Urgencia' },
  { key: 'festivo', label: 'Festivo & Temporada' },
];

export const SocialKitPanel: React.FC<SocialKitPanelProps> = ({
  brandName,
  title,
  subtitle,
  seasonTag,
  shareUrl,
  currencySymbol = '$',
  deliveryNotes,
  instagramHandle,
  products = [],
  onOpenAISettings,
}) => {
  const [tone, setTone] = useState<DiffusionTone>('cercano');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [kitResult, setKitResult] = useState<SocialKitResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<'wa' | 'status' | 'ig' | null>(null);

  const featuredProducts = useMemo(() => {
    const active = products.filter((p) => !p.isPaused);
    const prioritized = [
      ...active.filter((p) => p.isSeasonalSpecial || (p.originalPrice && p.originalPrice > p.price)),
      ...active.filter((p) => !p.isSeasonalSpecial && !(p.originalPrice && p.originalPrice > p.price)),
    ];
    return prioritized.slice(0, 8);
  }, [products]);

  const handleGenerate = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'social_kit',
          payload: {
            brandName,
            title,
            subtitle,
            seasonTag,
            shareUrl,
            currencySymbol,
            tone,
            deliveryNotes,
            instagramHandle,
            featuredProducts: featuredProducts.map((p) => ({
              name: p.name,
              price: p.price,
              discountLabel: p.discountLabel,
              isSeasonalSpecial: p.isSeasonalSpecial,
            })),
          },
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {}

      if (!res.ok) {
        if (data?.code === 'NO_AI_CONFIGURED') {
          setErrorMsg('No tienes ninguna clave de IA conectada. Configura tu suscripción primero.');
        } else {
          setErrorMsg(data?.error || `Error (${res.status}): No se pudo generar el kit de difusión.`);
        }
        return;
      }

      if (!data?.result) {
        setErrorMsg('La IA no devolvió un resultado válido.');
        return;
      }

      setKitResult({
        whatsappBroadcast: data.result.whatsappBroadcast || '',
        whatsappStatusShort: data.result.whatsappStatusShort || '',
        instagramCaption: data.result.instagramCaption || '',
        hashtags: Array.isArray(data.result.hashtags) ? data.result.hashtags : [],
      });
    } catch (err: any) {
      setErrorMsg(
        err?.message ? `Error de conexión: ${err.message}` : 'Error de conexión al generar con IA.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const copyText = (text: string, key: 'wa' | 'status' | 'ig') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleOpenWhatsApp = () => {
    if (!kitResult?.whatsappBroadcast) return;
    const encoded = encodeURIComponent(kitResult.whatsappBroadcast);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1">
            <span className="block leading-relaxed">{errorMsg}</span>
            {onOpenAISettings && (
              <button
                type="button"
                onClick={onOpenAISettings}
                className="inline-flex items-center gap-1 font-bold underline text-amber-900 hover:text-amber-950 transition cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-amber-700" />
                <span>Abrir Configuración de IA →</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tone selector */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-stone-700">
          Tono de comunicación
        </label>
        <div className="flex flex-wrap gap-1.5">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setTone(opt.key)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                tone === opt.key
                  ? 'bg-stone-900 text-amber-300 border-stone-900 shadow-2xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-stone-500">
          Incluye automáticamente tu enlace público, marca y {featuredProducts.length}{' '}
          {featuredProducts.length === 1 ? 'producto destacado' : 'productos destacados'}.
        </p>
      </div>

      {/* Generate CTA */}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={isLoading}
        className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            <span>Redactando mensajes con IA...</span>
          </>
        ) : kitResult ? (
          <>
            <RefreshCw className="w-4 h-4 text-amber-400" />
            <span>Regenerar Kit con otro tono</span>
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4 text-amber-400" />
            <span>Generar Mensajes para WhatsApp y Redes</span>
          </>
        )}
      </button>

      {/* Generated Cards */}
      {kitResult && (
        <div className="space-y-3 pt-1 animate-in fade-in duration-200">
          {/* 1. WhatsApp Broadcast */}
          <div className="p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp (Clientes / Lista de Difusión)</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText(kitResult.whatsappBroadcast, 'wa')}
                  className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                >
                  {copiedKey === 'wa' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>Enviar</span>
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              value={kitResult.whatsappBroadcast}
              onChange={(e) =>
                setKitResult((prev) => (prev ? { ...prev, whatsappBroadcast: e.target.value } : prev))
              }
              className="w-full px-3 py-2 bg-white border border-emerald-200/90 rounded-xl text-xs text-stone-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>

          {/* 2. Short Status / Stories */}
          <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <Megaphone className="w-4 h-4 text-amber-600" />
                <span>Estados de WhatsApp / Stories</span>
              </span>
              <button
                type="button"
                onClick={() => copyText(kitResult.whatsappStatusShort, 'status')}
                className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              >
                {copiedKey === 'status' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={2}
              value={kitResult.whatsappStatusShort}
              onChange={(e) =>
                setKitResult((prev) =>
                  prev ? { ...prev, whatsappStatusShort: e.target.value } : prev
                )
              }
              className="w-full px-3 py-2 bg-white border border-amber-200/90 rounded-xl text-xs text-stone-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-600/30"
            />
          </div>

          {/* 3. Instagram / TikTok Caption */}
          <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-pink-600" />
                <span>Instagram / TikTok (Post o Reel)</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const fullCaption =
                    kitResult.hashtags.length > 0
                      ? `${kitResult.instagramCaption}\n\n${kitResult.hashtags.join(' ')}`
                      : kitResult.instagramCaption;
                  copyText(fullCaption, 'ig');
                }}
                className="px-2.5 py-1 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              >
                {copiedKey === 'ig' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copiar con hashtags</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              rows={4}
              value={kitResult.instagramCaption}
              onChange={(e) =>
                setKitResult((prev) => (prev ? { ...prev, instagramCaption: e.target.value } : prev))
              }
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs text-stone-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-stone-500/30"
            />
            {kitResult.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {kitResult.hashtags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-800 border border-pink-200/80 text-[10px] font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
