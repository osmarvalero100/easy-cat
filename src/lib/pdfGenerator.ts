import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const printBrowserCatalog = (): void => {
  if (typeof window === 'undefined') return;
  window.print();
};

/**
 * Converts an image URL (including cross-origin URLs) to a base64 Data URL.
 * Ensures html2canvas renders external images cleanly without CORS issues.
 */
async function toDataUrl(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return url;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    // If fetch fails (offline or blocked), fallback to original URL
    return url;
  }
}

export const exportCatalogToPdfFile = async (
  containerId: string = 'catalog-pages-container',
  filename: string = 'Catalogo-Productos.pdf',
  onProgress?: (step: string) => void
): Promise<void> => {
  if (typeof window === 'undefined') return;

  onProgress?.('Preparando catálogo para exportación...');

  // Ensure fonts are ready
  try {
    await document.fonts?.ready;
  } catch (e) {
    // Font loading fallback
  }

  // Query all catalog pages in the preview
  const pageElements = document.querySelectorAll<HTMLElement>('.catalog-page');

  if (!pageElements || pageElements.length === 0) {
    throw new Error('No se encontraron páginas para exportar.');
  }

  // A4 dimensions in mm: 210 x 297
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pdfWidth = 210;
  const pdfHeight = 297;

  // Standard A4 pixel proportions at 96 DPI
  const A4_WIDTH_PX = 794;
  const A4_HEIGHT_PX = 1123;

  // Create an off-screen staging container with fixed A4 dimensions
  const stagingContainer = document.createElement('div');
  stagingContainer.id = 'pdf-staging-container';
  stagingContainer.style.position = 'fixed';
  stagingContainer.style.left = '-99999px';
  stagingContainer.style.top = '0';
  stagingContainer.style.width = `${A4_WIDTH_PX}px`;
  stagingContainer.style.height = `${A4_HEIGHT_PX}px`;
  stagingContainer.style.overflow = 'hidden';
  stagingContainer.style.zIndex = '-9999';
  stagingContainer.style.pointerEvents = 'none';
  document.body.appendChild(stagingContainer);

  try {
    for (let i = 0; i < pageElements.length; i++) {
      const pageEl = pageElements[i];
      onProgress?.(`Procesando página ${i + 1} de ${pageElements.length}...`);

      // Deep clone the page element
      const clonedPage = pageEl.cloneNode(true) as HTMLElement;
      const isDensePage = clonedPage.getAttribute('data-dense-page') === 'true';

      // Force fixed A4 width and strip screen artifacts (shadows, rounded corners, transforms)
      clonedPage.style.display = 'flex';
      clonedPage.style.flexDirection = 'column';
      clonedPage.style.justifyContent = 'space-between';
      clonedPage.style.width = `${A4_WIDTH_PX}px`;
      clonedPage.style.height = 'auto';
      clonedPage.style.minHeight = `${A4_HEIGHT_PX}px`;
      clonedPage.style.maxHeight = 'none';
      clonedPage.style.boxSizing = 'border-box';
      clonedPage.style.margin = '0';
      clonedPage.style.boxShadow = 'none';
      clonedPage.style.borderRadius = '0';
      clonedPage.style.transform = 'none';
      clonedPage.style.overflow = 'visible';

      // Editorial padding matching A4 print proportions (compact for 3-4 product pages)
      clonedPage.style.padding = isDensePage ? '24px 34px' : '42px 48px';

      // Remove any interactive buttons (e.g. "Pedir por WhatsApp") and print-hidden items
      const interactiveButtons = clonedPage.querySelectorAll('button, .print\\:hidden');
      interactiveButtons.forEach((btn) => btn.remove());

      // Ensure product grid is strictly 2 columns on product pages with stretch alignment
      const grids = clonedPage.querySelectorAll('.grid');
      grids.forEach((grid) => {
        grid.classList.remove('grid-cols-1');
        grid.classList.add('grid-cols-2');
        (grid as HTMLElement).style.display = 'grid';
        (grid as HTMLElement).style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        (grid as HTMLElement).style.gap = isDensePage ? '10px' : '20px';
        (grid as HTMLElement).style.alignItems = 'stretch';
      });

      // Ensure product image container height fits cleanly within A4 alongside readable typography
      const productImgs = clonedPage.querySelectorAll('.product-card-img-container');
      const targetImgHeight = isDensePage ? '126px' : '190px';
      productImgs.forEach((imgWrap) => {
        (imgWrap as HTMLElement).style.height = targetImgHeight;
        (imgWrap as HTMLElement).style.maxHeight = targetImgHeight;
        (imgWrap as HTMLElement).style.width = '100%';
        (imgWrap as HTMLElement).style.overflow = 'hidden';
      });

      // Ensure cover hero image container has controlled height
      const coverHeroImgs = clonedPage.querySelectorAll('.cover-hero-img-container');
      coverHeroImgs.forEach((imgWrap) => {
        (imgWrap as HTMLElement).style.height = '270px';
        (imgWrap as HTMLElement).style.maxHeight = '270px';
        (imgWrap as HTMLElement).style.width = '100%';
        (imgWrap as HTMLElement).style.overflow = 'hidden';
      });

      // Clear backdrop-filters which can cause rendering anomalies in html2canvas
      clonedPage.querySelectorAll<HTMLElement>('*').forEach((el) => {
        if (el.style) {
          el.style.backdropFilter = 'none';
          (el.style as unknown as Record<string, string>)['-webkit-backdrop-filter'] = 'none';
        }
      });

      // Inline all images as base64 Data URLs to completely eliminate CORS failures
      const images = Array.from(clonedPage.querySelectorAll('img'));
      await Promise.all(
        images.map(async (img) => {
          img.crossOrigin = 'anonymous';
          if (img.src && !img.src.startsWith('data:')) {
            const dataUrl = await toDataUrl(img.src);
            img.src = dataUrl;
          }
          if (!img.complete) {
            await new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          }
        })
      );

      // Mount into staging container (allow auto height temporarily to detect any overflow)
      stagingContainer.style.height = 'auto';
      stagingContainer.style.overflow = 'visible';
      stagingContainer.replaceChildren(clonedPage);

      // Brief pause for browser layout stabilization
      await new Promise((r) => setTimeout(r, 100));

      let naturalHeight = clonedPage.scrollHeight;

      // If an unusually dense 3-4 product page still exceeds A4 height, tighten image & spacing first
      if (naturalHeight > A4_HEIGHT_PX && isDensePage) {
        clonedPage.style.padding = '18px 30px';
        grids.forEach((grid) => {
          (grid as HTMLElement).style.gap = '8px';
        });
        productImgs.forEach((imgWrap) => {
          (imgWrap as HTMLElement).style.height = '104px';
          (imgWrap as HTMLElement).style.maxHeight = '104px';
        });
        await new Promise((r) => setTimeout(r, 40));
        naturalHeight = clonedPage.scrollHeight;
      }

      const captureHeight = Math.max(A4_HEIGHT_PX, naturalHeight);
      clonedPage.style.height = `${captureHeight}px`;
      clonedPage.style.maxHeight = `${captureHeight}px`;
      clonedPage.style.overflow = 'hidden';
      stagingContainer.style.height = `${captureHeight}px`;
      stagingContainer.style.overflow = 'hidden';

      const pageBg = getComputedStyle(pageEl).backgroundColor || '#FAF8F5';

      // High-resolution canvas capture (scale: 2.2 = 1746 x 2470 px for sharp, crisp print)
      const canvas = await html2canvas(clonedPage, {
        scale: 2.2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: pageBg,
        logging: false,
        width: A4_WIDTH_PX,
        height: captureHeight,
        windowWidth: A4_WIDTH_PX,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);

      if (i > 0) {
        pdf.addPage('a4', 'portrait');
      }

      if (captureHeight > A4_HEIGHT_PX) {
        // Fill full A4 page with background color, then fit unclipped page proportionally
        const rgbMatch = pageBg.match(/\d+/g);
        if (rgbMatch && rgbMatch.length >= 3) {
          pdf.setFillColor(Number(rgbMatch[0]), Number(rgbMatch[1]), Number(rgbMatch[2]));
        } else {
          pdf.setFillColor(250, 248, 245);
        }
        pdf.rect(0, 0, pdfWidth, pdfHeight, 'F');
        const fitWidth = pdfWidth * (A4_HEIGHT_PX / captureHeight);
        const offsetX = (pdfWidth - fitWidth) / 2;
        pdf.addImage(imgData, 'JPEG', offsetX, 0, fitWidth, pdfHeight, undefined, 'FAST');
      } else {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      }
    }

    onProgress?.('Guardando archivo PDF...');
    pdf.save(filename);
  } finally {
    if (stagingContainer && stagingContainer.parentNode) {
      stagingContainer.parentNode.removeChild(stagingContainer);
    }
  }
};

