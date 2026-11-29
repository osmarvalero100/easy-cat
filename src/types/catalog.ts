export type SeasonKey = 
  | 'navidad' 
  | 'amor_amistad' 
  | 'madres' 
  | 'baby_shower'
  | 'graduaciones'
  | 'eventos_religiosos'
  | 'otono' 
  | 'minimalista' 
  | 'personalizado';

export interface ProductColor {
  name: string;
  hex: string;
}

export type CandleColor = ProductColor;

export interface ProductGroup {
  id: string;
  name: string;
  subtitle?: string;
  description?: string;
}

export interface Product {
  id: string;
  name: string;
  sku?: string;
  price: number;
  originalPrice?: number;
  discountLabel?: string;
  currency: string;
  description: string;
  heightCm: number;
  widthCm: number;
  fragrances: string[];
  colors: ProductColor[];
  includes?: string[];
  image: string;
  images?: string[];
  burnTimeHours?: number;
  waxType?: string;
  isSeasonalSpecial?: boolean;
  isSoldOut?: boolean;
  isPaused?: boolean;
  groupId?: string;
  sortOrder?: number;
}

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  cardBackground: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
}

export interface ThemeConfig {
  season: SeasonKey;
  palette: ThemeColors;
  fontFamily: 'editorial' | 'serif' | 'modern';
  coverLayout: 'minimal-editorial' | 'botanical-split' | 'lux-framed';
  productGridStyle: 'classic-editorial' | 'modern-magazine' | 'compact-cards';
  showDimensionsVisual: boolean;
  showFragrances: boolean;
  showColorSwatches: boolean;
  showIncludes?: boolean;
  currencySymbol: string;
}

export interface CustomSocialLink {
  id: string;
  name: string;
  url: string;
}

export interface ContactInfo {
  whatsapp: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  pinterest?: string;
  website?: string;
  customSocials?: CustomSocialLink[];
  location?: string;
  deliveryNotes?: string;
}

export interface Project {
  id: string;
  userId: number;
  name: string;
  slug: string;
  logoUrl?: string;
  description?: string;
  defaultCurrency?: string;
  defaultContact?: ContactInfo;
  createdAt?: string;
  updatedAt?: string;
  catalogCount?: number;
}

export const DEFAULT_CATALOG_LOGO = '/easy-cat-logo.svg';

/**
 * Checks whether a catalog or project has a real uploaded custom logo.
 */
export function hasCustomLogo(logo?: string | null): boolean {
  if (!logo || typeof logo !== 'string') return false;
  const trimmed = logo.trim();
  if (!trimmed || trimmed === '/gaos-candles.svg' || trimmed === '/easy-cat-logo.svg') {
    return false;
  }
  return true;
}

/**
 * Extracts 1 or 2 monogram initials from a brand or project name.
 * e.g. "Mi Marca" -> "MM", "Studio Creativo" -> "SC", "Moda & Arte" -> "MA"
 */
export function getBrandInitials(name?: string): string {
  if (!name || !name.trim()) return 'EC';
  const clean = name.trim().replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s]/g, ' ').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'EC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Returns the effective catalog logo URL or undefined if none.
 */
export function getCatalogLogo(brandLogo?: string | null): string {
  if (!hasCustomLogo(brandLogo)) {
    return '';
  }
  return brandLogo!.trim();
}

/**
 * Merges a catalog's contact info with a project's default contact info.
 * Any field that already has a non-empty value in the catalog is preserved.
 * Any empty or missing field is populated with the project's default value.
 */
export function mergeContactWithProjectDefaults(
  catalogContact?: Partial<ContactInfo> | null,
  projectContact?: Partial<ContactInfo> | null
): ContactInfo {
  const cat = catalogContact || {};
  const proj = projectContact || {};

  // Treat legacy demo contact placeholders as unassigned so project defaults take precedence
  const isDemoWhatsapp = cat.whatsapp === '+57 300 123 4567';
  const isDemoInstagram = cat.instagram === '@gaos.candles';
  const isDemoWebsite = cat.website === 'https://gaoscandles.com';

  const catWhatsapp = isDemoWhatsapp ? '' : (cat.whatsapp?.trim() || '');
  const catInstagram = isDemoInstagram ? '' : (cat.instagram?.trim() || '');
  const catWebsite = isDemoWebsite ? '' : (cat.website?.trim() || '');

  return {
    whatsapp: catWhatsapp || (proj.whatsapp?.trim() || ''),
    website: catWebsite || (proj.website?.trim() || ''),
    instagram: catInstagram || (proj.instagram?.trim() || ''),
    facebook: cat.facebook && cat.facebook.trim() ? cat.facebook.trim() : (proj.facebook?.trim() || ''),
    tiktok: cat.tiktok && cat.tiktok.trim() ? cat.tiktok.trim() : (proj.tiktok?.trim() || ''),
    pinterest: cat.pinterest && cat.pinterest.trim() ? cat.pinterest.trim() : (proj.pinterest?.trim() || ''),
    location: cat.location && cat.location.trim() ? cat.location.trim() : (proj.location?.trim() || ''),
    deliveryNotes: cat.deliveryNotes && cat.deliveryNotes.trim() ? cat.deliveryNotes.trim() : (proj.deliveryNotes?.trim() || ''),
    customSocials: (cat.customSocials && cat.customSocials.length > 0)
      ? cat.customSocials
      : (proj.customSocials || []),
  };
}

export interface Catalog {
  id: string;
  projectId: string;
  userId?: number;
  slug: string;
  title: string;
  subtitle: string;
  seasonTag: string;
  editionYear: string;
  brandName: string;
  brandLogo?: string;
  coverImage: string;
  introText: string;
  featuredSectionTitle?: string;
  regularSectionTitle?: string;
  footerText?: string;
  productGroups?: ProductGroup[];
  products: Product[];
  theme: ThemeConfig;
  contact: ContactInfo;
  updatedAt: string;
}

export interface User {
  id: number;
  email: string;
  name?: string;
  createdAt?: string;
}

export type AIProvider = 'openai' | 'gemini' | 'anthropic' | 'openrouter';

export interface UserAISettings {
  id?: number;
  userId: number;
  provider: AIProvider;
  apiKey: string;
  modelName?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Returns a normalized array of image URLs for a product.
 * Falls back to [product.image] if images array is not provided.
 */
export function getProductImages(product: Partial<Product> | null | undefined): string[] {
  if (!product) return [];
  if (Array.isArray(product.images) && product.images.length > 0) {
    const valid = product.images.filter(
      (img): img is string => typeof img === 'string' && img.trim().length > 0
    );
    if (valid.length > 0) return valid;
  }
  if (product.image && typeof product.image === 'string' && product.image.trim().length > 0) {
    return [product.image];
  }
  return [];
}
