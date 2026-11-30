import { Catalog } from '../types/catalog';

// Vercel serverless functions reject request bodies larger than 4.5 MB (413).
// Keep a safety margin for JSON overhead (~4.2 MB).
export const MAX_SAVE_PAYLOAD_BYTES = Math.floor(4.2 * 1024 * 1024);

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/**
 * Resizes and re-encodes an image data URL as JPEG (or WebP/PNG preserved for transparency when requested).
 * Returns the original string if it is not a data URL or compression does not reduce its size.
 */
export async function compressImageDataUrl(
  dataUrl: string | undefined,
  maxDim = 1200,
  quality = 0.82,
  keepTransparency = false
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.startsWith('data:image/svg')) {
    return dataUrl || '';
  }

  try {
    const img = await loadImage(dataUrl);
    let width = img.width;
    let height = img.height;

    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;

    if (!keepTransparency) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    const compressed = keepTransparency
      ? canvas.toDataURL('image/webp', quality)
      : canvas.toDataURL('image/jpeg', quality);

    return compressed.length < dataUrl.length ? compressed : dataUrl;
  } catch {
    return dataUrl;
  }
}

export const readFileAsDataUrl = (file: File | Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

/**
 * Downloads a remote image URL (e.g. from AI image generation or Unsplash)
 * and converts it into a compressed data URL for permanent offline storage.
 * Falls back to returning the original URL if fetching or converting fails.
 */
export async function urlToCompressedDataUrl(
  url: string,
  maxDim = 1600,
  quality = 0.82
): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:image/')) {
    return compressImageDataUrl(url, maxDim, quality);
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    const dataUrl = await readFileAsDataUrl(blob);
    return await compressImageDataUrl(dataUrl, maxDim, quality);
  } catch {
    return url;
  }
}

const payloadSize = (catalog: Catalog) => new Blob([JSON.stringify(catalog)]).size;

/**
 * Progressively recompresses embedded images (cover, logo, primary image, and all product gallery images)
 * until the catalog JSON fits under the serverless request body limit. Returns the (possibly) smaller catalog.
 */
export async function shrinkCatalogForSave(catalog: Catalog): Promise<Catalog> {
  if (payloadSize(catalog) <= MAX_SAVE_PAYLOAD_BYTES) return catalog;

  const passes: Array<[number, number]> = [
    [1400, 0.78],
    [1100, 0.72],
    [900, 0.65],
    [750, 0.58],
    [600, 0.52],
    [480, 0.45],
    [380, 0.40],
  ];

  let current = catalog;
  for (const [coverDim, quality] of passes) {
    const productDim = Math.min(coverDim, 900);

    const compressedCover = current.coverImage
      ? await compressImageDataUrl(current.coverImage, coverDim, quality)
      : current.coverImage;

    const compressedLogo = current.brandLogo
      ? await compressImageDataUrl(current.brandLogo, 500, quality, true)
      : current.brandLogo;

    const compressedProducts = await Promise.all(
      current.products.map(async (p) => {
        // 1. Compress all images in p.images gallery if present
        let newImages: string[] | undefined = undefined;
        if (Array.isArray(p.images) && p.images.length > 0) {
          newImages = await Promise.all(
            p.images.map((img) => compressImageDataUrl(img, productDim, quality))
          );
        }

        // 2. Compress primary image p.image
        const primarySource = newImages?.[0] || p.image;
        const newPrimary = await compressImageDataUrl(primarySource, productDim, quality);

        if (newImages && newImages.length > 0) {
          newImages[0] = newPrimary;
        }

        return {
          ...p,
          image: newPrimary,
          images: newImages || (newPrimary ? [newPrimary] : []),
        };
      })
    );

    current = {
      ...current,
      coverImage: compressedCover,
      brandLogo: compressedLogo,
      products: compressedProducts,
    };

    if (payloadSize(current) <= MAX_SAVE_PAYLOAD_BYTES) break;
  }

  return current;
}

export const getCatalogPayloadSize = payloadSize;
