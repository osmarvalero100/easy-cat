import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Product, CandleColor, ProductGroup } from '../../types/catalog';
import { VisualDimensionIndicator } from '../preview/VisualDimensionIndicator';
import { ProductImageModal } from '../preview/ProductImageModal';
import {
  X,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  Image as ImageIcon,
  PackageCheck,
  Check,
  Loader2,
  Layers,
  Tag,
  Percent,
  BadgePercent,
  Globe,
  Pause,
  Star,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Link2,
} from 'lucide-react';

export interface DiscountScopeAction {
  scope: 'single' | 'group' | 'catalog';
  percent: number;
  fixedDiscount?: number;
  discountType: 'percentage' | 'fixedPrice';
  targetGroupId?: string;
  label?: string;
  removeDiscount?: boolean;
}

interface ProductFormModalProps {
  product?: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Product, discountAction?: DiscountScopeAction) => void;
  currencySymbol?: string;
  suggestedFragrances?: string[];
  suggestedIncludes?: string[];
  groups?: ProductGroup[];
  defaultGroupId?: string;
  allProducts?: Product[];
  brandName?: string;
}

const DEFAULT_SUGGESTED_INCLUDES = [
  'Caja de regalo',
  'Tarjeta dedicatoria',
  'Bolsa de lienzo / Funda',
  'Certificado de autenticidad',
  'Instrucciones de cuidado',
  'Empaque de protección',
];

const SAMPLE_GALLERY_IMAGES = [
  { label: 'Moda · Saco Navideño Tradicional', url: 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=800&q=80' },
  { label: 'Cerámica · Tazón de Gres Artesanal', url: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80' },
  { label: 'Textil & Ropa · Suéter de Lana', url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80' },
  { label: 'Accesorios & Marroquinería', url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80' },
  { label: 'Joyería & Detalles Finos', url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80' },
  { label: 'Hogar & Decoración', url: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=800&q=80' },
  { label: 'Velas & Aromas de Autor', url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80' },
  { label: 'Café & Gourmet', url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80' },
];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  product,
  isOpen,
  onClose,
  onSave,
  currencySymbol = '$',
  suggestedFragrances = [],
  suggestedIncludes = [],
  groups = [],
  defaultGroupId,
  allProducts = [],
  brandName,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const generateUniqueId = () => `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  const resolvedInitialGroupId =
    product?.groupId ||
    defaultGroupId ||
    (groups && groups.length > 0 ? groups[0].id : undefined);

  // Discount state
  const hasInitialDiscount = Boolean(product?.originalPrice && product.originalPrice > product.price);
  const initialRegularPrice = hasInitialDiscount ? (product?.originalPrice || 35000) : (product?.price || 35000);
  const initialDiscountedPrice = hasInitialDiscount ? product!.price : Math.round(initialRegularPrice * 0.8);
  const initialDiscountPercent = hasInitialDiscount
    ? Math.max(1, Math.min(99, Math.round(((initialRegularPrice - product!.price) / initialRegularPrice) * 100)))
    : 20;

  const [regularPrice, setRegularPrice] = useState<number>(initialRegularPrice);
  const [hasDiscount, setHasDiscount] = useState<boolean>(hasInitialDiscount);
  const [discountType, setDiscountType] = useState<'percentage' | 'fixedPrice'>('percentage');
  const [discountPercent, setDiscountPercent] = useState<number>(initialDiscountPercent);
  const [discountedPrice, setDiscountedPrice] = useState<number>(initialDiscountedPrice);
  const [discountLabel, setDiscountLabel] = useState<string>(product?.discountLabel || '');
  const [discountScope, setDiscountScope] = useState<'single' | 'group' | 'catalog'>('single');

  const [formData, setFormData] = useState<Product>(
    product
      ? {
          ...product,
          images: Array.isArray(product.images) && product.images.length > 0
            ? product.images
            : (product.image ? [product.image] : [SAMPLE_GALLERY_IMAGES[0].url]),
          isSoldOut: Boolean(product.isSoldOut),
          isPaused: Boolean(product.isPaused),
          includes: product.includes || [],
          groupId: resolvedInitialGroupId,
        }
      : {
          id: generateUniqueId(),
          name: '',
          sku: `PRD-${Math.floor(100 + Math.random() * 900)}`,
          price: 35000,
          currency: currencySymbol,
          description: '',
          heightCm: 10,
          widthCm: 7,
          fragrances: [],
          colors: [],
          includes: [],
          image: SAMPLE_GALLERY_IMAGES[0].url,
          images: [SAMPLE_GALLERY_IMAGES[0].url],
          burnTimeHours: undefined,
          waxType: undefined,
          isSeasonalSpecial: false,
          isSoldOut: false,
          isPaused: false,
          groupId: resolvedInitialGroupId,
        }
  );

  useEffect(() => {
    const hasInitDiscount = Boolean(product?.originalPrice && product.originalPrice > product.price);
    const regPrice = hasInitDiscount ? (product?.originalPrice || 35000) : (product ? product.price : 35000);
    const discPrice = hasInitDiscount ? product!.price : Math.round(regPrice * 0.8);
    const discPct = hasInitDiscount
      ? Math.max(1, Math.min(99, Math.round(((regPrice - product!.price) / regPrice) * 100)))
      : 20;

    setRegularPrice(regPrice);
    setHasDiscount(hasInitDiscount);
    setDiscountType('percentage');
    setDiscountPercent(discPct);
    setDiscountedPrice(discPrice);
    setDiscountLabel(product?.discountLabel || '');
    setDiscountScope('single');
    setVisionError(null);
    setVisionSuggestion(null);
    setVisionAutoApplied(false);

    if (product) {
      const initImgs = Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : (product.image ? [product.image] : [SAMPLE_GALLERY_IMAGES[0].url]);
      setFormData({
        ...product,
        images: initImgs,
        image: initImgs[0] || product.image || '',
        isSoldOut: Boolean(product.isSoldOut),
        isPaused: Boolean(product.isPaused),
        price: hasInitDiscount ? product.price : regPrice,
        includes: product.includes || [],
        groupId: product.groupId || defaultGroupId || (groups && groups.length > 0 ? groups[0].id : undefined),
      });
    } else {
      setFormData({
        id: generateUniqueId(),
        name: '',
        sku: `PRD-${Math.floor(100 + Math.random() * 900)}`,
        price: 35000,
        currency: currencySymbol,
        description: '',
        heightCm: 10,
        widthCm: 7,
        fragrances: [],
        colors: [],
        includes: [],
        image: SAMPLE_GALLERY_IMAGES[0].url,
        images: [SAMPLE_GALLERY_IMAGES[0].url],
        burnTimeHours: undefined,
        waxType: undefined,
        isSeasonalSpecial: false,
        isSoldOut: false,
        isPaused: false,
        groupId: defaultGroupId || (groups && groups.length > 0 ? groups[0].id : undefined),
      });
    }
  }, [product, isOpen, currencySymbol, defaultGroupId, groups]);

  const handleRegularPriceChange = (val: number) => {
    const safeVal = Math.max(0, val);
    setRegularPrice(safeVal);
    if (hasDiscount) {
      if (discountType === 'percentage') {
        setDiscountedPrice(Math.max(0, Math.round(safeVal * (1 - discountPercent / 100))));
      } else {
        if (discountedPrice >= safeVal) {
          setDiscountedPrice(Math.max(0, Math.round(safeVal * 0.8)));
        }
      }
    }
  };

  const handleToggleDiscount = (enabled: boolean) => {
    setHasDiscount(enabled);
    if (enabled) {
      setDiscountedPrice(Math.max(0, Math.round(regularPrice * (1 - discountPercent / 100))));
    }
  };

  const handleDiscountPercentChange = (pct: number) => {
    const safePct = Math.max(1, Math.min(99, pct));
    setDiscountPercent(safePct);
    setDiscountedPrice(Math.max(0, Math.round(regularPrice * (1 - safePct / 100))));
  };

  const handleDiscountedPriceChange = (val: number) => {
    const safeVal = Math.max(0, val);
    setDiscountedPrice(safeVal);
    if (regularPrice > 0 && safeVal < regularPrice) {
      const calcPct = Math.round(((regularPrice - safeVal) / regularPrice) * 100);
      setDiscountPercent(Math.max(1, Math.min(99, calcPct)));
    }
  };

  const [newFragrance, setNewFragrance] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#2D4A3E');
  const [newIncludeItem, setNewIncludeItem] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [autoAnalyzeOnUpload, setAutoAnalyzeOnUpload] = useState(true);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionAutoApplied, setVisionAutoApplied] = useState(false);
  const [visionSuggestion, setVisionSuggestion] = useState<{
    name: string;
    description: string;
    material: string;
    suggestedAttributes: string[];
    suggestedColors: CandleColor[];
  } | null>(null);

  const handleGenerateAIDescription = async () => {
    setIsGeneratingAI(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'product_description',
          payload: {
            name: formData.name || 'Producto Artesanal',
            fragrances: formData.fragrances,
            waxType: formData.waxType || undefined,
            material: formData.waxType || undefined,
            brandName: 'Artesanal',
          },
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {}

      if (!res.ok) {
        if (data?.code === 'NO_AI_CONFIGURED') {
          setAiError('No tienes una clave de IA configurada. Ve a Asistente IA > Configuración.');
        } else {
          setAiError(data?.error || `Error (${res.status}): No se pudo generar la descripción con IA.`);
        }
        return;
      }

      if (data?.result?.description) {
        setFormData((prev) => ({
          ...prev,
          description: data.result.description,
          fragrances:
            (!prev.fragrances || prev.fragrances.length === 0) && data.result.suggestedFragrances
              ? data.result.suggestedFragrances
              : prev.fragrances,
        }));
      }
    } catch (err: any) {
      setAiError(err?.message ? `Error de conexión: ${err.message}` : 'Error de conexión con la IA.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const applyVisionResult = (
    result: {
      name: string;
      description: string;
      material: string;
      suggestedAttributes: string[];
      suggestedColors: CandleColor[];
    },
    mode: 'empty_only' | 'replace_all'
  ) => {
    setFormData((prev) => {
      const nextName =
        mode === 'replace_all'
          ? result.name || prev.name
          : !prev.name.trim() && result.name
          ? result.name
          : prev.name;
      const nextDesc =
        mode === 'replace_all'
          ? result.description || prev.description
          : !prev.description.trim() && result.description
          ? result.description
          : prev.description;
      const nextMaterial =
        mode === 'replace_all'
          ? result.material || prev.waxType
          : !(prev.waxType || '').trim() && result.material
          ? result.material
          : prev.waxType;
      const nextAttrs =
        mode === 'replace_all'
          ? result.suggestedAttributes.length > 0
            ? result.suggestedAttributes
            : prev.fragrances
          : prev.fragrances.length === 0 && result.suggestedAttributes.length > 0
          ? result.suggestedAttributes
          : prev.fragrances;
      const nextColors =
        mode === 'replace_all'
          ? result.suggestedColors.length > 0
            ? result.suggestedColors
            : prev.colors
          : prev.colors.length === 0 && result.suggestedColors.length > 0
          ? result.suggestedColors
          : prev.colors;

      return {
        ...prev,
        name: nextName,
        description: nextDesc,
        waxType: nextMaterial,
        fragrances: nextAttrs,
        colors: nextColors,
      };
    });
  };

  const analyzeProductImageWithAI = async (
    imageUrl: string,
    options?: { autoMode?: boolean }
  ) => {
    if (!imageUrl || isAnalyzingImage) return;
    const autoMode = Boolean(options?.autoMode);
    setIsAnalyzingImage(true);
    setVisionError(null);
    setVisionAutoApplied(false);
    if (!autoMode) {
      setVisionSuggestion(null);
    }

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'analyze_product_image',
          payload: {
            image: imageUrl,
            brandName: brandName || 'Marca de Autor',
          },
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {}

      if (!res.ok) {
        if (autoMode && data?.code === 'NO_AI_CONFIGURED') {
          return;
        }
        if (data?.code === 'NO_AI_CONFIGURED') {
          setVisionError('No tienes una clave de IA configurada. Ve a Asistente IA > Configuración.');
        } else {
          setVisionError(data?.error || `Error (${res.status}): No se pudo analizar la fotografía con IA.`);
        }
        return;
      }

      const r = data?.result;
      if (!r) {
        if (!autoMode) setVisionError('La IA no devolvió datos válidos para esta fotografía.');
        return;
      }

      const parsed = {
        name: typeof r.name === 'string' ? r.name : '',
        description: typeof r.description === 'string' ? r.description : '',
        material: typeof r.material === 'string' ? r.material : '',
        suggestedAttributes: Array.isArray(r.suggestedAttributes) ? r.suggestedAttributes : [],
        suggestedColors: Array.isArray(r.suggestedColors) ? r.suggestedColors : [],
      };

      setVisionSuggestion(parsed);

      if (autoMode) {
        applyVisionResult(parsed, 'empty_only');
        setVisionAutoApplied(true);
      }
    } catch (err: any) {
      if (!autoMode) {
        setVisionError(
          err?.message ? `Error de conexión: ${err.message}` : 'Error de conexión al analizar la foto.'
        );
      }
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const [showGallery, setShowGallery] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewModalIndex, setPreviewModalIndex] = useState(0);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const currentImagesList = Array.isArray(formData.images) && formData.images.length > 0
    ? formData.images
    : (formData.image ? [formData.image] : []);

  const handleImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    setIsUploadingImages(true);

    try {
      const processed: string[] = [];

      for (const file of fileList) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (uploadEvent) => {
            const result = uploadEvent.target?.result as string;
            if (!result) return resolve('');

            const img = new Image();
            img.onload = () => {
              const MAX_DIM = 1000;
              let width = img.width;
              let height = img.height;

              if (width > MAX_DIM || height > MAX_DIM) {
                if (width > height) {
                  height = Math.round((height * MAX_DIM) / width);
                  width = MAX_DIM;
                } else {
                  width = Math.round((width * MAX_DIM) / height);
                  height = MAX_DIM;
                }
              }

              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', 0.80));
              } else {
                resolve(result);
              }
            };
            img.onerror = () => resolve(result);
            img.src = result;
          };
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });

        if (dataUrl) {
          processed.push(dataUrl);
        }
      }

      if (processed.length > 0) {
        setFormData((prev) => {
          const existing = Array.isArray(prev.images) && prev.images.length > 0
            ? prev.images
            : (prev.image ? [prev.image] : []);
          const updated = [...existing, ...processed];
          return {
            ...prev,
            images: updated,
            image: updated[0] || '',
          };
        });

        if (
          autoAnalyzeOnUpload &&
          (!formData.name.trim() || !formData.description.trim() || formData.colors.length === 0)
        ) {
          void analyzeProductImageWithAI(processed[0], { autoMode: true });
        }
      }
    } finally {
      setIsUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleSetPrimaryImage = (index: number) => {
    setFormData((prev) => {
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? [...prev.images]
        : (prev.image ? [prev.image] : []);
      if (index <= 0 || index >= existing.length) return prev;
      const [chosen] = existing.splice(index, 1);
      existing.unshift(chosen);
      return {
        ...prev,
        images: existing,
        image: existing[0] || '',
      };
    });
  };

  const handleRemoveImage = (index: number) => {
    setFormData((prev) => {
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? [...prev.images]
        : (prev.image ? [prev.image] : []);
      const updated = existing.filter((_, i) => i !== index);
      return {
        ...prev,
        images: updated,
        image: updated[0] || '',
      };
    });
  };

  const handleMoveImage = (fromIdx: number, toIdx: number) => {
    setFormData((prev) => {
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? [...prev.images]
        : (prev.image ? [prev.image] : []);
      if (fromIdx < 0 || fromIdx >= existing.length || toIdx < 0 || toIdx >= existing.length) {
        return prev;
      }
      const item = existing[fromIdx];
      existing.splice(fromIdx, 1);
      existing.splice(toIdx, 0, item);
      return {
        ...prev,
        images: existing,
        image: existing[0] || '',
      };
    });
  };

  const handleAddUrlImage = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setFormData((prev) => {
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? [...prev.images]
        : (prev.image ? [prev.image] : []);
      const updated = [...existing, trimmed];
      return {
        ...prev,
        images: updated,
        image: updated[0] || '',
      };
    });
    setImageUrlInput('');
    setShowUrlInput(false);
  };

  const handleAddSampleImage = (url: string) => {
    setFormData((prev) => {
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? [...prev.images]
        : (prev.image ? [prev.image] : []);
      const updated = [...existing, url];
      return {
        ...prev,
        images: updated,
        image: updated[0] || '',
      };
    });
    setShowGallery(false);
  };

  const handleAddFragrance = (fragranceToAdd?: string) => {
    const frag = fragranceToAdd || newFragrance.trim();
    if (!frag) return;
    if (!formData.fragrances.includes(frag)) {
      setFormData((prev) => ({
        ...prev,
        fragrances: [...prev.fragrances, frag],
      }));
    }
    if (!fragranceToAdd) setNewFragrance('');
  };

  const handleRemoveFragrance = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      fragrances: prev.fragrances.filter((_, i) => i !== index),
    }));
  };

  const handleAddColor = () => {
    if (!newColorName.trim()) return;
    setFormData((prev) => ({
      ...prev,
      colors: [...prev.colors, { name: newColorName.trim(), hex: newColorHex }],
    }));
    setNewColorName('');
  };

  const handleRemoveColor = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index),
    }));
  };

  const handleAddInclude = (itemToAdd?: string) => {
    const item = (itemToAdd || newIncludeItem).trim();
    if (!item) return;
    const current = formData.includes || [];
    if (!current.includes(item)) {
      setFormData((prev) => ({
        ...prev,
        includes: [...(prev.includes || []), item],
      }));
    }
    if (!itemToAdd) setNewIncludeItem('');
  };

  const handleRemoveInclude = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      includes: (prev.includes || []).filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const finalSellingPrice = hasDiscount ? Math.max(0, discountedPrice) : Math.max(0, regularPrice);
    const finalOriginalPrice = hasDiscount && regularPrice > discountedPrice ? Math.max(0, regularPrice) : undefined;
    const finalDiscountLabel = hasDiscount && discountLabel.trim() ? discountLabel.trim() : undefined;

    const rawImages = Array.isArray(formData.images) && formData.images.length > 0
      ? formData.images.filter((img) => typeof img === 'string' && img.trim().length > 0)
      : (formData.image ? [formData.image] : []);
    const primaryImage = rawImages[0] || formData.image || '';

    const sanitizedProduct: Product = {
      ...formData,
      image: primaryImage,
      images: rawImages,
      name: formData.name.trim(),
      sku: (formData.sku || '').trim(),
      price: finalSellingPrice,
      originalPrice: finalOriginalPrice,
      discountLabel: finalDiscountLabel,
      heightCm: Number.isFinite(Number(formData.heightCm)) ? Math.max(0, Number(formData.heightCm)) : 0,
      widthCm: Number.isFinite(Number(formData.widthCm)) ? Math.max(0, Number(formData.widthCm)) : 0,
      burnTimeHours: (formData.burnTimeHours != null && Number.isFinite(Number(formData.burnTimeHours))) ? Math.max(0, Number(formData.burnTimeHours)) : undefined,
      fragrances: Array.isArray(formData.fragrances) ? formData.fragrances : [],
      colors: Array.isArray(formData.colors) ? formData.colors : [],
      includes: Array.isArray(formData.includes) ? formData.includes : [],
    };

    onSave(sanitizedProduct, {
      scope: discountScope,
      percent: hasDiscount ? discountPercent : 0,
      fixedDiscount: hasDiscount ? Math.max(0, regularPrice - discountedPrice) : 0,
      discountType,
      targetGroupId: sanitizedProduct.groupId,
      label: finalDiscountLabel,
      removeDiscount: !hasDiscount,
    });
    onClose();
  };

  const currentGroupId = formData.groupId || groups[0]?.id;
  const currentGroup = groups.find((g) => g.id === currentGroupId);
  const currentGroupName = currentGroup?.name || 'Grupo actual';
  const groupProductsCount = (allProducts || []).filter((p) => (p.groupId || groups[0]?.id) === currentGroupId).length;
  const totalProductsCount = (allProducts || []).length;

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/75 backdrop-blur-xs overflow-y-auto">
      <div
        className="relative w-full max-w-3xl max-h-[86vh] my-auto flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden border border-stone-200 animate-in fade-in zoom-in-95 duration-200 z-[10000]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 sm:px-8 pt-6 pb-5 border-b border-stone-200 bg-stone-50/90">
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-serif text-stone-900">
              {product ? 'Editar Producto' : 'Nuevo Producto'}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Configura nombre, precio, descuentos especiales, dimensiones visuales, atributos y colores.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-stone-200/70 text-stone-400 hover:text-stone-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6">
          {/* Basic Info: Name, SKU, Price */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                Nombre del Producto *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ej. Saco Navideño Jacquard / Taza Cerámica / Reloj de Autor"
                className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                Código / SKU
              </label>
              <input
                type="text"
                value={formData.sku || ''}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                placeholder="NV-01"
                className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none uppercase font-mono"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1 flex items-center justify-between">
                <span>Precio Base ({currencySymbol}) *</span>
                {hasDiscount && (
                  <span className="text-[10px] text-rose-600 font-semibold lowercase">
                    (tachado)
                  </span>
                )}
              </label>
              <input
                type="number"
                required
                min="0"
                step="500"
                value={regularPrice}
                onChange={(e) => handleRegularPriceChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-semibold border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* ============================================================== */}
          {/* SECTION: DESCUENTOS ESPECIALES & OFERTAS (PRECIO TACHADO)     */}
          {/* ============================================================== */}
          <div className={`p-4 rounded-xl border transition-all duration-200 ${
            hasDiscount
              ? 'bg-gradient-to-br from-rose-50/70 via-amber-50/30 to-stone-50 border-rose-300 shadow-xs'
              : 'bg-stone-50/70 border-stone-200'
          }`}>
            {/* Section Header with Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-200/80">
              <div className="flex items-center gap-2.5">
                <div className={`p-1.5 rounded-lg ${hasDiscount ? 'bg-rose-600 text-white shadow-xs' : 'bg-stone-200 text-stone-600'}`}>
                  <BadgePercent className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-900">
                      Descuento Especial & Precio Anterior Tachado
                    </span>
                    {hasDiscount && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow-2xs">
                        Activo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Muestra el precio anterior tachado ({currencySymbol}{regularPrice.toLocaleString()}) para resaltar la rebaja especial.
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hasDiscount}
                  onChange={(e) => handleToggleDiscount(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600 shadow-inner"></div>
                <span className="ml-2 text-xs font-bold text-stone-700">
                  {hasDiscount ? 'Descuento Activado' : 'Activar Descuento'}
                </span>
              </label>
            </div>

            {/* Discount Configuration Body (Expanded when active) */}
            {hasDiscount && (
              <div className="pt-3 space-y-4 animate-in fade-in duration-200">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  {/* Left Column: Mode, Inputs & Chips */}
                  <div className="md:col-span-7 space-y-3">
                    {/* Mode Selector */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1">
                        Método de Descuento
                      </label>
                      <div className="flex items-center bg-stone-200/70 p-0.5 rounded-lg text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => {
                            setDiscountType('percentage');
                            setDiscountedPrice(Math.max(0, Math.round(regularPrice * (1 - discountPercent / 100))));
                          }}
                          className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            discountType === 'percentage'
                              ? 'bg-white text-stone-900 shadow-2xs font-bold'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          <Percent className="w-3.5 h-3.5 text-rose-600" />
                          <span>Porcentaje (%)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDiscountType('fixedPrice')}
                          className={`flex-1 py-1.5 px-3 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            discountType === 'fixedPrice'
                              ? 'bg-white text-stone-900 shadow-2xs font-bold'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          <Tag className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Precio Final Fijo ({currencySymbol})</span>
                        </button>
                      </div>
                    </div>

                    {/* If Percentage */}
                    {discountType === 'percentage' ? (
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600">
                          Porcentaje de Descuento
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <input
                              type="number"
                              min="1"
                              max="99"
                              value={discountPercent}
                              onChange={(e) => handleDiscountPercentChange(Number(e.target.value))}
                              className="w-full px-3 py-2 text-sm font-bold border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white pr-8 text-rose-700"
                            />
                            <span className="absolute right-3 top-2.5 text-xs font-bold text-stone-400 font-mono">%</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {[10, 15, 20, 25, 30, 50].map((pct) => (
                              <button
                                key={pct}
                                type="button"
                                onClick={() => handleDiscountPercentChange(pct)}
                                className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  discountPercent === pct
                                    ? 'bg-rose-600 text-white shadow-2xs scale-105'
                                    : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                                }`}
                              >
                                {pct}%
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* If Fixed Discounted Price */
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600">
                          Nuevo Precio de Venta con Descuento ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="500"
                          value={discountedPrice}
                          onChange={(e) => handleDiscountedPriceChange(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm font-bold border rounded-lg focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white text-emerald-800"
                        />
                        <p className="text-[10px] text-stone-500">
                          El precio regular ({currencySymbol}{regularPrice.toLocaleString()}) aparecerá tachado en el catálogo.
                        </p>
                      </div>
                    )}

                    {/* Promotional Tag / Badge */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1">
                        Insignia / Etiqueta Promocional (Opcional)
                      </label>
                      <input
                        type="text"
                        value={discountLabel}
                        onChange={(e) => setDiscountLabel(e.target.value)}
                        placeholder={`Ej. -${discountPercent}% OFF, OFERTA ESPECIAL, LIQUIDACIÓN`}
                        className="w-full px-3 py-1.5 text-xs border rounded-lg focus:ring-1 focus:ring-rose-500 focus:outline-none bg-white"
                      />
                    </div>
                  </div>

                  {/* Right Column: Live Strikethrough Preview Card */}
                  <div className="md:col-span-5 bg-white p-3.5 rounded-xl border border-rose-200/90 shadow-2xs flex flex-col justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-2">
                      Vista Previa de Precios en el Catálogo
                    </span>

                    <div className="p-3 bg-stone-50 rounded-lg border border-dashed border-stone-200 text-center space-y-1.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider bg-rose-600 text-white uppercase shadow-xs mb-1">
                        {discountLabel.trim() || `-${discountPercent}% OFF`}
                      </span>

                      <div className="flex flex-col items-center justify-center">
                        <span className="text-xs line-through text-stone-400 font-serif">
                          Antes: {currencySymbol}{regularPrice.toLocaleString()}
                        </span>
                        <span className="text-lg font-serif font-bold text-stone-900">
                          Ahora: <span className="text-rose-700">{currencySymbol}{discountedPrice.toLocaleString()}</span>
                        </span>
                      </div>

                      <div className="pt-1.5 border-t border-stone-200 text-[11px] font-medium text-emerald-700">
                        Ahorro cliente: {currencySymbol}{(Math.max(0, regularPrice - discountedPrice)).toLocaleString()} ({discountPercent}%)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scope Selector */}
                <div className="pt-3 border-t border-stone-200/80 space-y-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-stone-600" />
                      <span>Ámbito de Aplicación (¿A qué productos se aplica?)</span>
                    </span>
                    <p className="text-[11px] text-stone-500">
                      Elige si este descuento especial se aplica solo a este producto, a todos los de este grupo o a todo el catálogo.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Option 1: Solo este producto */}
                    <button
                      type="button"
                      onClick={() => setDiscountScope('single')}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                        discountScope === 'single'
                          ? 'bg-white border-rose-500 ring-2 ring-rose-500/30 shadow-xs'
                          : 'bg-white/80 border-stone-200 hover:bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="p-1.5 rounded-lg bg-stone-100 text-stone-700">
                          <Tag className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="radio"
                          name="discountScope"
                          checked={discountScope === 'single'}
                          onChange={() => setDiscountScope('single')}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                      </div>
                      <span className="text-xs font-bold text-stone-900 block">Solo este producto</span>
                      <span className="text-[10px] text-stone-500 leading-tight mt-0.5">
                        Aplica únicamente a este producto
                      </span>
                    </button>

                    {/* Option 2: A todo el grupo actual */}
                    <button
                      type="button"
                      onClick={() => setDiscountScope('group')}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                        discountScope === 'group'
                          ? 'bg-white border-rose-500 ring-2 ring-rose-500/30 shadow-xs'
                          : 'bg-white/80 border-stone-200 hover:bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                          <Layers className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="radio"
                          name="discountScope"
                          checked={discountScope === 'group'}
                          onChange={() => setDiscountScope('group')}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                      </div>
                      <span className="text-xs font-bold text-stone-900 block truncate" title={currentGroupName}>
                        A todo este grupo
                      </span>
                      <span className="text-[10px] text-stone-500 leading-tight mt-0.5 truncate">
                        {currentGroupName} ({groupProductsCount} {groupProductsCount === 1 ? 'producto' : 'productos'})
                      </span>
                    </button>

                    {/* Option 3: A todo el catálogo */}
                    <button
                      type="button"
                      onClick={() => setDiscountScope('catalog')}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                        discountScope === 'catalog'
                          ? 'bg-white border-rose-500 ring-2 ring-rose-500/30 shadow-xs'
                          : 'bg-white/80 border-stone-200 hover:bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                          <Globe className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="radio"
                          name="discountScope"
                          checked={discountScope === 'catalog'}
                          onChange={() => setDiscountScope('catalog')}
                          className="text-rose-600 focus:ring-rose-500"
                        />
                      </div>
                      <span className="text-xs font-bold text-stone-900 block">Todo el catálogo</span>
                      <span className="text-[10px] text-stone-500 leading-tight mt-0.5">
                        Todas las páginas ({totalProductsCount} {totalProductsCount === 1 ? 'producto' : 'productos'})
                      </span>
                    </button>
                  </div>

                  {discountScope !== 'single' && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        {discountScope === 'group'
                          ? `Al guardar, el ${discountPercent}% de descuento se aplicará a los ${groupProductsCount} productos de "${currentGroupName}".`
                          : `Al guardar, el ${discountPercent}% de descuento se aplicará a los ${totalProductsCount} productos del catálogo completo.`
                        }
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* If discount is turned OFF, but user wants to remove discounts from the whole group or catalog */}
            {!hasDiscount && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-stone-500 text-[11px]">
                  Sin descuento activo en este producto.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Deseas remover los descuentos de todos los productos en "${currentGroupName}"?`)) {
                        onSave(
                          {
                            ...formData,
                            price: regularPrice,
                            originalPrice: undefined,
                            discountLabel: undefined,
                          },
                          {
                            scope: 'group',
                            percent: 0,
                            targetGroupId: currentGroupId,
                            discountType: 'percentage',
                            removeDiscount: true,
                          }
                        );
                        onClose();
                      }
                    }}
                    className="text-[11px] text-stone-600 hover:text-stone-900 underline font-medium cursor-pointer"
                  >
                    Quitar descuentos a este grupo
                  </button>
                  <span className="text-stone-300">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('¿Deseas remover los descuentos de todo el catálogo completo?')) {
                        onSave(
                          {
                            ...formData,
                            price: regularPrice,
                            originalPrice: undefined,
                            discountLabel: undefined,
                          },
                          {
                            scope: 'catalog',
                            percent: 0,
                            discountType: 'percentage',
                            removeDiscount: true,
                          }
                        );
                        onClose();
                      }
                    }}
                    className="text-[11px] text-stone-600 hover:text-stone-900 underline font-medium cursor-pointer"
                  >
                    Quitar a todo el catálogo
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Group / Page Association */}
          {groups && groups.length > 0 && (
            <div className="p-3.5 bg-emerald-50/50 border border-emerald-200/80 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Agrupación / Título de Página *</span>
                </label>
                <span className="text-[10px] text-emerald-700 font-medium">
                  Determina en qué página A4 aparecerá este producto
                </span>
              </div>
              <select
                value={formData.groupId || groups[0]?.id || ''}
                onChange={(e) => setFormData({ ...formData, groupId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none font-medium text-stone-800 shadow-2xs"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} {g.subtitle ? `· ${g.subtitle}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                Descripción Corta & Sensorial
              </label>
              <button
                type="button"
                onClick={handleGenerateAIDescription}
                disabled={isGeneratingAI}
                className="text-[11px] font-semibold text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300/80 px-2 py-0.5 rounded-md flex items-center gap-1 transition disabled:opacity-50"
                title="Generar redacción evocadora y atributos con IA"
              >
                {isGeneratingAI ? (
                  <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                ) : (
                  <Sparkles className="w-3 h-3 text-amber-600" />
                )}
                <span>Redactar con IA</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe las características, materiales, textura, inspiración o notas clave del producto..."
              className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
            {aiError && (
              <p className="text-[11px] text-rose-600 mt-1">{aiError}</p>
            )}
          </div>

          {/* Dimensions Section (Alto y Ancho con Diagrama Visual) */}
          <div className="p-4 rounded-xl border bg-stone-50/70">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Dimensiones Parametrizadas & Silueta Visual
              </span>
              <span className="text-[11px] text-stone-500">
                Se actualiza en vivo para el cliente
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  ↕ Alto (cm)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    step="0.5"
                    value={formData.heightCm}
                    onChange={(e) => setFormData({ ...formData, heightCm: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-bold border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                  <span className="text-xs text-stone-500 font-mono">cm</span>
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  ↔ Ancho / Diámetro (cm)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="40"
                    step="0.5"
                    value={formData.widthCm}
                    onChange={(e) => setFormData({ ...formData, widthCm: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-bold border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                  <span className="text-xs text-stone-500 font-mono">cm</span>
                </div>
              </div>

              <div className="md:col-span-4 flex items-center justify-center bg-white p-2 rounded-lg border border-stone-200 min-h-[72px]">
                {Number(formData.heightCm) > 0 || Number(formData.widthCm) > 0 ? (
                  <VisualDimensionIndicator
                    heightCm={formData.heightCm}
                    widthCm={formData.widthCm}
                    color="#1F392B"
                  />
                ) : (
                  <span className="text-[11px] text-stone-400 italic text-center px-2">
                    Sin medidas asignadas (esta sección se ocultará en el catálogo)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Fragrances Tag Input */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Atributos, Notas Clave o Variantes
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2 p-2 bg-stone-50 border rounded-lg min-h-[42px]">
              {formData.fragrances.map((frag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-900 border border-emerald-200"
                >
                  {frag}
                  <button
                    type="button"
                    onClick={() => handleRemoveFragrance(idx)}
                    className="hover:text-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {formData.fragrances.length === 0 && (
                <span className="text-xs text-stone-400 italic">Sin atributos agregados</span>
              )}
            </div>

            {/* Input to add new fragrance */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newFragrance}
                onChange={(e) => setNewFragrance(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddFragrance();
                  }
                }}
                placeholder="Escribe un atributo o variante y presiona Enter (ej. Lana Merino, Talla M, Canela, Acabado Mate)..."
                className="flex-1 px-3 py-1.5 text-xs border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddFragrance()}
                className="px-3 py-1.5 bg-stone-800 text-white rounded-lg text-xs font-medium hover:bg-black transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar
              </button>
            </div>

            {/* Quick Suggestions for Season */}
            {suggestedFragrances.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-stone-400">Sugerencias de temporada:</span>
                {suggestedFragrances.map((frag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAddFragrance(frag)}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors"
                  >
                    + {frag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Colors List */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Colores Disponibles
            </label>
            <div className="space-y-2 mb-2">
              {formData.colors.map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 bg-stone-50 border rounded-lg"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-full border border-stone-300 shadow-2xs"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="text-xs font-medium text-stone-800">{c.name}</span>
                    <span className="text-[10px] text-stone-400 font-mono uppercase">{c.hex}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveColor(idx)}
                    className="text-stone-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add color */}
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                className="w-8 h-8 rounded border border-stone-300 cursor-pointer p-0.5 bg-white"
              />
              <input
                type="text"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                placeholder="Nombre del color (ej. Verde Bosque, Rojo Rubí)..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddColor();
                  }
                }}
                className="flex-1 px-3 py-1.5 text-xs border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddColor}
                className="px-3 py-1.5 bg-stone-800 text-white rounded-lg text-xs font-medium hover:bg-black transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar
              </button>
            </div>
          </div>

          {/* Multi-Image Upload & Gallery Manager */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Fotografías del Producto *
                </label>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Sube múltiples fotografías (ángulos, detalles, empaque). La primera foto será la portada principal.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-[11px] font-semibold text-amber-900 cursor-pointer select-none"
                  title="Cuando subas una foto y falten datos, la IA completará nombre, descripción, atributos y colores automáticamente"
                >
                  <input
                    type="checkbox"
                    checked={autoAnalyzeOnUpload}
                    onChange={(e) => setAutoAnalyzeOnUpload(e.target.checked)}
                    className="rounded border-amber-400 text-amber-700 focus:ring-amber-600"
                  />
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Auto-completar con IA al subir</span>
                </label>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 font-semibold border border-stone-200">
                  {currentImagesList.length} {currentImagesList.length === 1 ? 'foto' : 'fotos'}
                </span>
              </div>
            </div>

            {/* Thumbnails Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {currentImagesList.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className={`group/thumb relative aspect-square rounded-xl overflow-hidden border-2 bg-stone-100 transition-all ${
                    idx === 0
                      ? 'border-amber-500 shadow-xs ring-2 ring-amber-500/20'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Foto ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />

                  {/* Primary Badge */}
                  {idx === 0 ? (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-500 text-white shadow-xs flex items-center gap-1 z-10">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      Portada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryImage(idx)}
                      className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-semibold bg-black/60 hover:bg-black/90 text-white opacity-0 group-hover/thumb:opacity-100 transition-opacity z-10 flex items-center gap-1 cursor-pointer"
                      title="Establecer como fotografía principal"
                    >
                      <Star className="w-2.5 h-2.5" />
                      Principal
                    </button>
                  )}

                  {/* Hover Actions Toolbar */}
                  <div className="absolute inset-x-0 bottom-0 p-1 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center justify-between opacity-0 group-hover/thumb:opacity-100 transition-opacity z-10">
                    <div className="flex items-center gap-0.5">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => handleMoveImage(idx, idx - 1)}
                          className="p-1 rounded hover:bg-white/20 text-white transition cursor-pointer"
                          title="Mover a la izquierda"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                      )}
                      {idx < currentImagesList.length - 1 && (
                        <button
                          type="button"
                          onClick={() => handleMoveImage(idx, idx + 1)}
                          className="p-1 rounded hover:bg-white/20 text-white transition cursor-pointer"
                          title="Mover a la derecha"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewModalIndex(idx);
                          setPreviewModalOpen(true);
                        }}
                        className="p-1 rounded hover:bg-white/20 text-stone-200 hover:text-white transition cursor-pointer"
                        title="Ver ampliada"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="p-1 rounded hover:bg-rose-600/80 text-rose-200 hover:text-white transition cursor-pointer"
                        title="Eliminar esta foto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Add Photo Card Trigger */}
              <label className="cursor-pointer relative aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-emerald-600 bg-stone-50 hover:bg-emerald-50/40 flex flex-col items-center justify-center gap-1.5 p-2 text-center transition-all group">
                <div className="p-2 rounded-full bg-white shadow-2xs group-hover:scale-110 transition-transform">
                  <Upload className="w-4 h-4 text-stone-600 group-hover:text-emerald-700" />
                </div>
                <span className="text-[11px] font-bold text-stone-700 group-hover:text-emerald-900">
                  + Subir Fotos
                </span>
                <span className="text-[9px] text-stone-400 leading-tight">
                  Puedes seleccionar varias a la vez
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImagesUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Action Buttons Toolbar */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 text-white rounded-lg text-xs font-semibold hover:bg-black transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Subir Fotos de Archivo</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImagesUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => setShowGallery(!showGallery)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-stone-500" />
                <span>{showGallery ? 'Ocultar Galería Muestra' : 'Elegir de Galería Muestra'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5 text-stone-500" />
                <span>Pegar Enlace / URL</span>
              </button>

              {currentImagesList.length > 0 && (
                <button
                  type="button"
                  onClick={() => analyzeProductImageWithAI(currentImagesList[0], { autoMode: false })}
                  disabled={isAnalyzingImage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/90 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  title="Analiza la fotografía principal con IA para sugerir nombre, descripción, material, atributos y colores"
                >
                  {isAnalyzingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span>{isAnalyzingImage ? 'Analizando foto...' : 'Analizar Foto con IA'}</span>
                </button>
              )}

              {currentImagesList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewModalIndex(0);
                    setPreviewModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold transition-colors cursor-pointer ml-auto"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-stone-600" />
                  <span>Probar Modal Ampliado</span>
                </button>
              )}

              {isUploadingImages && (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                  Optimizando fotografías...
                </span>
              )}
            </div>

            {visionError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between gap-2">
                <span>{visionError}</span>
                <button
                  type="button"
                  onClick={() => setVisionError(null)}
                  className="text-rose-500 hover:text-rose-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {visionSuggestion && (
              <div className="p-3.5 bg-amber-50/70 border border-amber-300/80 rounded-xl space-y-2.5 animate-in fade-in duration-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>
                      {visionAutoApplied
                        ? 'Campos vacíos completados desde tu fotografía'
                        : 'Análisis visual con IA listo para aplicar'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!visionAutoApplied && (
                      <button
                        type="button"
                        onClick={() => {
                          applyVisionResult(visionSuggestion, 'empty_only');
                          setVisionAutoApplied(true);
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        Completar vacíos
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        applyVisionResult(visionSuggestion, 'replace_all');
                        setVisionSuggestion(null);
                        setVisionAutoApplied(false);
                      }}
                      className="px-2.5 py-1 bg-amber-900 hover:bg-amber-950 text-white rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>{visionAutoApplied ? 'Sobrescribir todo con esto' : 'Reemplazar todo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVisionSuggestion(null);
                        setVisionAutoApplied(false);
                      }}
                      className="p-1 text-stone-400 hover:text-stone-700"
                      title="Cerrar resumen"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-white/80 p-2.5 rounded-lg border border-amber-200/70">
                  <div>
                    <span className="font-bold text-stone-600">Nombre: </span>
                    <span className="text-stone-900 font-semibold">{visionSuggestion.name || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-stone-600">Material: </span>
                    <span className="text-stone-900">{visionSuggestion.material || '—'}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-bold text-stone-600">Descripción: </span>
                    <span className="text-stone-800 italic">"{visionSuggestion.description}"</span>
                  </div>
                  {visionSuggestion.suggestedAttributes.length > 0 && (
                    <div className="sm:col-span-2 flex flex-wrap items-center gap-1">
                      <span className="font-bold text-stone-600 mr-1">Atributos:</span>
                      {visionSuggestion.suggestedAttributes.map((attr, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-medium"
                        >
                          {attr}
                        </span>
                      ))}
                    </div>
                  )}
                  {visionSuggestion.suggestedColors.length > 0 && (
                    <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-stone-600">Colores detectados:</span>
                      {visionSuggestion.suggestedColors.map((c, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1 text-[10px] text-stone-800">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-stone-300 inline-block"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.name}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* URL Input Dropdown */}
            {showUrlInput && (
              <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex items-center gap-2">
                <input
                  type="url"
                  placeholder="https://ejemplo.com/foto-producto.jpg"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrlImage();
                    }
                  }}
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddUrlImage}
                  disabled={!imageUrlInput.trim()}
                  className="px-3 py-1.5 bg-stone-800 hover:bg-stone-900 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  Agregar Foto
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrlInput(false)}
                  className="px-2.5 py-1.5 text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}

            {/* Gallery Picker */}
            {showGallery && (
              <div className="p-3 bg-stone-50 border rounded-xl space-y-2">
                <p className="text-xs font-semibold text-stone-600">
                  Haz clic en cualquier imagen de estudio profesional para añadirla al producto:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SAMPLE_GALLERY_IMAGES.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddSampleImage(sample.url)}
                      className="group relative aspect-square rounded-lg overflow-hidden border border-stone-200 hover:border-emerald-600 transition-all text-left cursor-pointer"
                    >
                      <img
                        src={sample.url}
                        alt={sample.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/60 text-[9px] text-white p-1 truncate flex items-center justify-between">
                        <span className="truncate">{sample.label}</span>
                        <Plus className="w-3 h-3 shrink-0 ml-1" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* What's included (Packaging & Extras) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1 flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-emerald-700" />
              ¿Qué incluye este producto? (Empaque & Presentación)
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2 p-2 bg-stone-50 border rounded-lg min-h-[42px]">
              {(formData.includes || []).map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-900 border border-amber-200"
                >
                  <Check className="w-3 h-3 text-amber-700" />
                  {item}
                  <button
                    type="button"
                    onClick={() => handleRemoveInclude(idx)}
                    className="hover:text-red-600 ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {(!formData.includes || formData.includes.length === 0) && (
                <span className="text-xs text-stone-400 italic">Sin extras añadidos</span>
              )}
            </div>

            {/* Input to add new include item */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newIncludeItem}
                onChange={(e) => setNewIncludeItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInclude();
                  }
                }}
                placeholder="Ej. Caja de regalo, Funda protectora, Certificado de autenticidad..."
                className="flex-1 px-3 py-1.5 text-xs border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddInclude()}
                className="px-3 py-1.5 bg-stone-800 text-white rounded-lg text-xs font-medium hover:bg-black transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar
              </button>
            </div>

            {/* Quick Suggestions for Incluye */}
            {(suggestedIncludes.length > 0 ? suggestedIncludes : DEFAULT_SUGGESTED_INCLUDES).length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-stone-400">Sugerencias:</span>
                {(suggestedIncludes.length > 0 ? suggestedIncludes : DEFAULT_SUGGESTED_INCLUDES).map((sug, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAddInclude(sug)}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors"
                  >
                    + {sug}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Additional details: Duration & wax type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Duración / Tiempo de Uso (Opcional)
              </label>
              <input
                type="number"
                min="1"
                value={formData.burnTimeHours || ''}
                onChange={(e) => setFormData({ ...formData, burnTimeHours: Number(e.target.value) })}
                placeholder="45"
                className="w-full px-3 py-2 text-xs border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Material o Composición
              </label>
              <input
                type="text"
                value={formData.waxType || ''}
                onChange={(e) => setFormData({ ...formData, waxType: e.target.value })}
                placeholder="Ej. 100% Lana merino, Cerámica gres, Cuero genuino, Cera vegetal..."
                className="w-full px-3 py-2 text-xs border rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Disponibilidad y Estados del Producto */}
          <div className="pt-4 border-t border-stone-200">
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-stone-600" />
              <span>Disponibilidad & Estado en Catálogo</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Opción Agotado */}
              <label
                className={`relative flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  formData.isSoldOut
                    ? 'bg-stone-900/5 border-stone-800 ring-1 ring-stone-800'
                    : 'bg-white border-stone-200 hover:border-stone-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.isSoldOut || false}
                  onChange={(e) => setFormData({ ...formData, isSoldOut: e.target.checked })}
                  className="mt-0.5 rounded text-stone-900 focus:ring-stone-800 w-4 h-4 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-stone-900">
                      Marcar como Agotado
                    </span>
                    {formData.isSoldOut && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-stone-900 text-white uppercase">
                        Agotado
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                    Se muestra en el catálogo con aviso de sin stock y permite a los clientes consultar disponibilidad por WhatsApp.
                  </p>
                </div>
              </label>

              {/* Opción Pausa */}
              <label
                className={`relative flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  formData.isPaused
                    ? 'bg-amber-500/10 border-amber-600 ring-1 ring-amber-600'
                    : 'bg-white border-stone-200 hover:border-stone-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.isPaused || false}
                  onChange={(e) => setFormData({ ...formData, isPaused: e.target.checked })}
                  className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-stone-900">
                      Pausar Producto
                    </span>
                    {formData.isPaused && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase flex items-center gap-0.5">
                        <Pause className="w-2.5 h-2.5" />
                        Oculto
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                    Si el producto no tiene unidades, ocúltalo temporalmente del catálogo y del PDF sin necesidad de borrarlo.
                  </p>
                </div>
              </label>
            </div>

            {/* Opción Edición Especial */}
            <div className="mt-3">
              <label className="inline-flex items-center gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-stone-50">
                <input
                  type="checkbox"
                  checked={formData.isSeasonalSpecial || false}
                  onChange={(e) => setFormData({ ...formData, isSeasonalSpecial: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-xs font-semibold text-stone-700">
                  Destacar como "Edición Especial" de temporada
                </span>
              </label>
            </div>
          </div>
        </form>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-3 px-6 sm:px-8 py-4 sm:py-5 border-t border-stone-200 bg-stone-50/90">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 border border-stone-300 rounded-xl bg-white hover:bg-stone-50 transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-5 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl shadow-sm transition"
          >
            {product ? 'Guardar Cambios' : 'Agregar Producto al Catálogo'}
          </button>
        </div>
        {/* Image Zoom / Lightbox Modal for testing */}
        {previewModalOpen && (
          <ProductImageModal
            isOpen={previewModalOpen}
            onClose={() => setPreviewModalOpen(false)}
            productName={formData.name || 'Vista Previa de Fotografías'}
            productSku={formData.sku}
            productPrice={
              formData.price
                ? `${currencySymbol}${formData.price.toLocaleString('es-CO')}`
                : undefined
            }
            images={currentImagesList}
            initialIndex={previewModalIndex}
          />
        )}
      </div>
    </div>,
    document.body
  );
};
