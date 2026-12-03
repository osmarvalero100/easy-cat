import dns from 'dns';
import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getAISettingsByUserId } from '@/lib/db';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in environments without dns module support
}

interface GenerateRequest {
  task:
    | 'product_description'
    | 'batch_extract'
    | 'intro_text'
    | 'suggest_palette'
    | 'cover_image'
    | 'analyze_product_image'
    | 'catalog_audit'
    | 'social_kit';
  payload: any;
  provider?: string;
  model?: string;
}

interface ResolvedImage {
  mimeType: string;
  base64Data: string;
  dataUrl: string;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31)
    ) {
      return true;
    }
  }
  return false;
}

async function resolveImageToBase64(imageInput: string): Promise<ResolvedImage> {
  if (!imageInput || typeof imageInput !== 'string') {
    throw new Error('Debes proporcionar una imagen válida para analizar.');
  }

  const trimmed = imageInput.trim();
  const dataUrlMatch = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (dataUrlMatch) {
    const mimeType = dataUrlMatch[1];
    const base64Data = dataUrlMatch[2].replace(/\s+/g, '');
    return {
      mimeType,
      base64Data,
      dataUrl: `data:${mimeType};base64,${base64Data}`,
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error('Formato de imagen no válido. Usa una foto subida o una URL HTTPS.');
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error('Solo se admiten imágenes en formato base64 o enlaces HTTP/HTTPS.');
  }
  if (isPrivateOrLocalHostname(parsedUrl.hostname)) {
    throw new Error('No se permiten direcciones locales o privadas para analizar imágenes.');
  }

  const imgRes = await fetch(parsedUrl.toString(), { signal: AbortSignal.timeout(10000) });
  if (!imgRes.ok) {
    throw new Error(`No se pudo descargar la imagen para analizarla (${imgRes.status}).`);
  }

  const contentType = (imgRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const mimeType = contentType.startsWith('image/') ? contentType : 'image/jpeg';
  const buffer = Buffer.from(await imgRes.arrayBuffer());
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error('La imagen supera el tamaño máximo permitido (8 MB) para análisis con IA.');
  }
  const base64Data = buffer.toString('base64');
  return {
    mimeType,
    base64Data,
    dataUrl: `data:${mimeType};base64,${base64Data}`,
  };
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const body: GenerateRequest = await request.json();
    const { task, payload, provider: requestedProvider } = body || {};

    const configuredSettings = await getAISettingsByUserId(user.id);
    if (!configuredSettings || configuredSettings.length === 0) {
      return NextResponse.json(
        {
          error: 'No tienes ninguna clave de IA configurada. Ve a Configuración de IA para conectar tu suscripción de Gemini, OpenAI o Claude.',
          code: 'NO_AI_CONFIGURED',
        },
        { status: 400 }
      );
    }

    // Pick provider
    const setting = requestedProvider
      ? configuredSettings.find((s) => s.provider === requestedProvider && s.isActive)
      : configuredSettings.find((s) => s.isActive) || configuredSettings[0];

    if (!setting) {
      return NextResponse.json(
        { error: `No se encontró clave activa para el proveedor ${requestedProvider || 'predeterminado'}.` },
        { status: 400 }
      );
    }

    // Build system prompt and user prompt based on task
    let systemPrompt = '';
    let userPrompt = '';
    let resolvedImage: ResolvedImage | null = null;
    const maxTokens = task === 'catalog_audit' ? 4096 : 1200;

    if (task === 'product_description') {
      systemPrompt =
        'Eres un redactor editorial y copywriter comercial de lujo especializado en catálogos y marcas (estilo Kinfolk, Cereal, Vogue, Zara Home). Escribe descripciones sensoriales, evocadoras, persuasivas y concisas (máximo 45 palabras) ideales para diagramación A4 sin romper el diseño. Te adaptas con total precisión al tipo y categoría de producto indicado (moda, textil, velas, cerámica, joyería, cosmética, papelería, gourmet, etc.) sin asumir ni forzar categorías no solicitadas.';
      userPrompt = `Genera una descripción sensorial y elegante para este producto:
Nombre del producto: ${payload.name}
Detalles / Notas / Atributos: ${(payload.fragrances || []).join(', ') || 'No especificado'}
Material o Composición: ${payload.waxType || payload.material || 'No especificado'}
Estilo de la marca: ${payload.brandName || 'Artesanal y de autor'}

REGLAS CRÍTICAS:
1. Redacta una descripción sensorial y elegante de máximo 45 palabras.
2. ADAPTACIÓN AL PRODUCTO (CERO SESGO): Enfócate estrictamente en el producto indicado en el nombre y atributos (por ejemplo: si es un saco o prenda de vestir, describe la textura del tejido, calidez y estilo; NUNCA hables de cera, aromas de quemado ni velas a menos que el producto sea efectivamente una vela).
3. Sugiere 3 atributos o notas destacadas acordes a este producto.

Responde en formato JSON con la siguiente estructura exacta:
{
  "description": "Texto sensorial elegante de max 45 palabras enfocado estrictamente en este producto",
  "suggestedFragrances": ["atributo o nota destacada 1", "atributo o nota destacada 2", "atributo o nota destacada 3"],
  "suggestedAttributes": ["atributo destacado 1", "atributo destacado 2", "atributo destacado 3"]
}`;
    } else if (task === 'intro_text') {
      systemPrompt =
        'Eres el director creativo de una editorial de diseño y marcas de autor. Redactas manifiestos de bienvenida y notas de presentación de colección para catálogos comerciales y artesanales de cualquier rubro (moda, hogar, velas, papelería, gastronomía, diseño textil, etc.).';
      userPrompt = `Escribe un texto editorial de bienvenida y manifiesto para la portada/página introductoria de este catálogo:
Marca: ${payload.brandName}
Temporada o Colección: ${payload.seasonTag || payload.title || 'Colección Actual'}
Enfoque o Filosofía: ${payload.philosophy || 'Diseño de autor, calidad artesanal, dedicación en cada detalle y pasión por crear piezas únicas.'}

REGLAS CRÍTICAS:
1. Respeta fielmente el rubro y la filosofía de la marca.
2. NO asumas ni menciones velas ni ningún producto en particular a menos que el enfoque o el título lo indiquen explícitamente.

Responde en formato JSON con:
{
  "introText": "Texto editorial de 60 a 90 palabras, poético, profesional y acogedor"
}`;
    } else if (task === 'batch_extract') {
      systemPrompt =
        'Eres un extractor estructurado de datos de catálogo comercial. Analizas texto desordenado (de WhatsApp, notas o listas de precios) de cualquier rubro (ropa, calzado, velas, accesorios, decoración, alimentos, etc.) y extraes productos limpios en formato JSON.';
      userPrompt = `Extrae la lista de productos del siguiente texto:
"""
${payload.rawText}
"""

REGLAS:
- Extrae cada producto con su nombre limpio, precio numérico y breve descripción.
- Si el texto incluye medidas (alto/ancho en cm), extráelas en heightCm y widthCm numéricos.
- Si incluye atributos, notas, variantes o materiales, inclúyelos en "fragrances" o "attributes" como arreglo de strings.
- NO agregues datos inventados de velas (como cera o tiempo de quemado) a productos que no sean velas.

Responde únicamente un JSON con la estructura:
{
  "products": [
    {
      "name": "Nombre limpio del producto",
      "price": 35000,
      "description": "Breve descripción",
      "heightCm": 10,
      "widthCm": 7,
      "fragrances": ["Característica o variante 1", "Característica o variante 2"]
    }
  ]
}`;
    } else if (task === 'cover_image') {
      systemPrompt =
        'Eres un Director de Arte y Fotógrafo Comercial galardonado para editoriales y catálogos de lujo (estilo Kinfolk, Cereal Magazine, Vogue, Architectural Digest, Zara Home). Diseñas prompts fotográficos maestros en INGLÉS para generadores de imágenes fotorrealistas de alta gama.';
      userPrompt = `Diseña un prompt fotográfico maestro en INGLÉS para la portada horizontal (proporción 12:7 o 16:9) de un catálogo comercial o editorial de alta gama.

INFORMACIÓN DEL CATÁLOGO:
- Idea o Instrucción del usuario: ${payload.userIdea || 'Bodegón fotográfico editorial de alta gama con iluminación natural suave'}
- Marca: ${payload.brandName || 'Marca de Autor'}
- Temporada o Colección: ${payload.seasonTag || payload.catalogTitle || 'Colección Actual'}

REGLAS CRÍTICAS PARA EL PROMPT DE IMAGEN:
1. PRIORIDAD TOTAL A LA IDEA DEL USUARIO (CERO SESGO - REGLA FUNDAMENTAL):
   - El sujeto visual principal DEBE corresponder con total exactitud a lo que el usuario pide en "Idea o Instrucción del usuario" (por ejemplo: si pide sacos navideños con estampados tradicionales, la imagen DEBE ser estrictamente de sacos/suéteres navideños de lana con estampados tradicionales; si pide ropa, calzado, vajilla, cerámica, joyería o velas, la imagen debe ser exactamente sobre ese producto o categoría).
   - ESTÁ COMPLETAMENTE PROHIBIDO incluir velas, cera, llamas o candelabros a menos que el usuario lo haya solicitado explícitamente en su idea.
   - Si la marca contiene la palabra "Candles" o "Velas" pero el usuario pide otro producto o temática (ejemplo: sacos navideños), IGNORA la referencia a velas y genera la imagen exclusivamente sobre lo que el usuario pidió.
2. IDIOMA OBLIGATORIO: Debe estar 100% en INGLÉS.
3. Composición: Fotografía editorial horizontal de portada, encuadre balanceado, bodegón de estudio o ambiente acogedor adaptado al producto del usuario, texturas nobles y reales (ej. lana tejida, lino, madera noble o el entorno adecuado al producto), iluminación natural suave matutina o de hora dorada, sombras suaves y poéticas, espacio negativo limpio para maquetación digital de títulos encima.
4. Especificaciones técnicas: Shot on Hasselblad medium format, 50mm or 35mm lens, f/2.8, shallow depth of field, natural soft light, hyper-realistic, 8k resolution, cinematic grain, clean negative space.
5. PROHIBIDO TOTALMENTE: NO texto, NO palabras, NO letras, NO tipografías, NO logos, NO marcas de agua en la imagen (el catálogo pondrá los títulos de forma digital encima).
6. Extensión: Entre 45 y 75 palabras en inglés.

Responde ÚNICAMENTE un JSON con esta estructura exacta:
{
  "imagePrompt": "Master photographic prompt in English describing the exact requested subject...",
  "conceptTitle": "Título corto y poético en español para el concepto (ej: Calidez Festiva Tradicional)",
  "aestheticSummary": "Breve explicación en español de 1-2 frases sobre la composición visual y la iluminación elegida"
}`;
    } else if (task === 'analyze_product_image') {
      resolvedImage = await resolveImageToBase64(payload?.image);
      systemPrompt =
        'Eres un curador de producto y copywriter editorial de lujo para catálogos comerciales (estilo Kinfolk, Zara Home, Vogue). Analizas fotografías reales de productos con precisión visual objetiva y redactas fichas comerciales en español.';
      userPrompt = `Observa cuidadosamente esta fotografía de producto y extrae su ficha comercial para un catálogo editorial A4.
Contexto de marca (solo referencia de estilo, NO inventes un producto distinto al de la foto): ${payload?.brandName || 'Marca de Autor'}

REGLAS CRÍTICAS:
1. Describe EXCLUSIVAMENTE lo que realmente se observa en la fotografía (ropa, calzado, cerámica, joyería, alimentos, cosmética, velas, decoración, etc.). CERO sesgo hacia categorías no visibles.
2. "name": Nombre comercial atractivo y conciso en español (3 a 6 palabras).
3. "description": Descripción sensorial y persuasiva en español de MÁXIMO 45 palabras, lista para diagramación A4.
4. "material": Material o composición principal visible (ej. "Lana tejida", "Cerámica gres esmaltada", "Cuero natural", "Acero inoxidable", "Cera vegetal").
5. "suggestedAttributes": Arreglo de exactamente 3 atributos o detalles destacados observables en la foto (ej. acabado, textura, estilo, uso).
6. "suggestedColors": Arreglo de 1 a 3 colores principales visibles en el producto (no del fondo neutro, salvo si es parte del producto), cada uno con "name" en español y "hex" hexadecimal válido (#RRGGBB).

Responde ÚNICAMENTE un JSON con esta estructura exacta:
{
  "name": "Nombre comercial del producto",
  "description": "Descripción sensorial elegante de máximo 45 palabras",
  "material": "Material principal visible",
  "suggestedAttributes": ["Atributo 1", "Atributo 2", "Atributo 3"],
  "suggestedColors": [
    { "name": "Nombre del color", "hex": "#2D4A3E" }
  ]
}`;
    } else if (task === 'catalog_audit') {
      const inputProducts = Array.isArray(payload?.products) ? payload.products.slice(0, 35) : [];
      if (inputProducts.length === 0) {
        return NextResponse.json(
          { error: 'El catálogo no tiene productos para auditar.' },
          { status: 400 }
        );
      }

      const compactProducts = inputProducts.map((p: any) => ({
        id: String(p.id),
        name: String(p.name || 'Sin nombre'),
        description: String(p.description || ''),
        wordCount: String(p.description || '').trim() ? String(p.description || '').trim().split(/\s+/).length : 0,
        attributes: Array.isArray(p.fragrances) ? p.fragrances : [],
        material: p.waxType || '',
        colorsCount: Array.isArray(p.colors) ? p.colors.length : 0,
        hasDiscountWithoutLabel: Boolean(p.originalPrice && Number(p.originalPrice) > Number(p.price) && !p.discountLabel),
      }));

      systemPrompt =
        'Eres un Director Editorial y Editor Jefe de catálogos impresos A4 de alta gama. Auditas fichas de productos para unificar tono comercial, corregir descripciones vacías o demasiado largas (>45 palabras) que rompen la grilla A4, y enriquecer atributos clave sin inventar categorías ajenas a cada producto.';
      userPrompt = `Audita los siguientes productos del catálogo:
Marca: ${payload?.brandName || 'Marca de Autor'}
Colección / Temporada: ${payload?.seasonTag || 'Colección Actual'}

Productos (JSON):
${JSON.stringify(compactProducts)}

CRITERIOS DE AUDITORÍA:
1. Revisa cada producto buscando:
   - Descripción vacía, muy corta (< 8 palabras) o genérica.
   - Descripción demasiado larga (> 45 palabras) que desborda la tarjeta A4.
   - Tono comercial poco atractivo o inconsistente frente al estilo de la marca.
   - Falta de atributos destacados ("attributes" vacío o menor a 2 elementos).
   - Producto con descuento activo sin etiqueta ("hasDiscountWithoutLabel": true).
2. Incluye en "suggestions" ÚNICAMENTE los productos que realmente necesiten mejora o pulido editorial. Si un producto ya está impecable, no lo incluyas.
3. En cada sugerencia:
   - Mantén el "productId" y "productName" EXACTOS del JSON recibido.
   - "improvedDescription": Redacción sensorial/comercial elegante en español, estrictamente entre 20 y 45 palabras, fiel a ese producto específico (NUNCA menciones velas/cera si el producto no es una vela).
   - "suggestedAttributes": 3 atributos claros y útiles acordes al producto (si ya tenía buenos atributos, consérvalos o mejóralos).
   - "suggestedDiscountLabel": Solo si "hasDiscountWithoutLabel" es true, sugiere una etiqueta corta (ej. "Edición Especial", "Oferta"); si no aplica, usa null.
   - "issues": Lista corta de problemas detectados (ej. ["Sin descripción", "Faltan atributos"]).
   - "severity": "high" (sin descripción o >55 palabras), "medium" (mejorable o faltan atributos), "low" (pulido ligero).
4. "score": Puntaje editorial global actual del catálogo (0 a 100) antes de aplicar las mejoras.

Responde ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "score": 76,
  "summary": "Resumen editorial breve en español (1-2 frases) sobre el estado del catálogo",
  "suggestions": [
    {
      "productId": "id-exacto",
      "productName": "Nombre exacto",
      "severity": "high",
      "issues": ["Descripción vacía", "Sin atributos destacados"],
      "reason": "Explicación breve de la mejora",
      "improvedDescription": "Texto pulido de 20 a 45 palabras...",
      "suggestedAttributes": ["Atributo 1", "Atributo 2", "Atributo 3"],
      "suggestedDiscountLabel": null
    }
  ]
}`;
    } else if (task === 'social_kit') {
      const toneMap: Record<string, string> = {
        cercano: 'Cercano, cálido y artesanal (como recomendándole a un cliente fiel por chat)',
        lujo: 'Editorial, sofisticado y minimalista (estilo revista de diseño / marca de autor)',
        promocional: 'Comercial, directo y con sentido de oportunidad (resaltando ofertas y disponibilidad)',
        festivo: 'Alegre, emotivo y de temporada (ideal para regalos y ocasiones especiales)',
      };
      const selectedTone = toneMap[payload?.tone] || toneMap.cercano;
      const featuredProducts = Array.isArray(payload?.featuredProducts)
        ? payload.featuredProducts.slice(0, 8)
        : [];
      const shareUrl = payload?.shareUrl || '';
      const currency = payload?.currencySymbol || '$';

      systemPrompt =
        'Eres un estratega de social media y copywriter conversacional experto en ventas por WhatsApp e Instagram para marcas y emprendimientos en Latinoamérica. Redactas mensajes naturales, persuasivos, con formato limpio y listos para copiar y enviar.';
      userPrompt = `Genera un Kit de Difusión para promocionar este catálogo interactivo:
Marca: ${payload?.brandName || 'Nuestra Marca'}
Título del catálogo: ${payload?.title || 'Catálogo Actual'}
Subtítulo: ${payload?.subtitle || ''}
Colección / Temporada: ${payload?.seasonTag || ''}
Enlace público del catálogo: ${shareUrl || '(enlace del catálogo)'}
Tono deseado: ${selectedTone}
Notas de entrega / envíos: ${payload?.deliveryNotes || 'No especificado'}
Instagram: ${payload?.instagramHandle || 'No especificado'}
Productos destacados (muestra): ${JSON.stringify(
        featuredProducts.map((p: any) => ({
          name: p.name,
          price: `${currency}${Number(p.price || 0).toLocaleString()}`,
          discountLabel: p.discountLabel || null,
          isSeasonalSpecial: Boolean(p.isSeasonalSpecial),
        }))
      )}

REGLAS CRÍTICAS:
1. "whatsappBroadcast": Mensaje para enviar a clientes o listas de difusión por WhatsApp (60 a 110 palabras). Usa *negritas* estilo WhatsApp (*texto*), viñetas con emojis sutiles mencionando 2 o 3 productos destacados reales (si los hay) con su precio, menciona brevemente envíos/pedidos si aplica, e incluye el enlace exacto "${shareUrl}" al final con un llamado a la acción claro.
2. "whatsappStatusShort": Texto muy breve (15 a 30 palabras) ideal para Estados de WhatsApp o Historias de Instagram anunciando la colección e invitando a abrir el catálogo.
3. "instagramCaption": Copy para post o reel de Instagram/TikTok (50 a 90 palabras) con gancho inicial en la primera línea, cuerpo evocador fiel al rubro real de los productos y llamado a la acción (ej. "Pide el catálogo por DM o en el link de la bio"). No inventes categorías de productos que no existan en la muestra.
4. "hashtags": Arreglo de 5 a 8 hashtags relevantes en español (sin espacios, empezando con #) acordes a la marca y sus productos reales.

Responde ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "whatsappBroadcast": "Mensaje listo para WhatsApp...",
  "whatsappStatusShort": "Texto corto para estados/stories...",
  "instagramCaption": "Caption para Instagram/TikTok...",
  "hashtags": ["#Marca", "#Coleccion", "#Regalos"]
}`;
    } else {
      return NextResponse.json({ error: 'Tarea de IA no reconocida' }, { status: 400 });
    }

    let aiResultText = '';

    // Provider call
    if (setting.provider === 'openai' || setting.provider === 'openrouter') {
      const endpoint =
        setting.provider === 'openrouter'
          ? 'https://openrouter.ai/api/v1/chat/completions'
          : 'https://api.openai.com/v1/chat/completions';

      const model = setting.modelName || (setting.provider === 'openrouter' ? 'openai/gpt-4o-mini' : 'gpt-4o-mini');

      let res: Response;
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${setting.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              resolvedImage
                ? {
                    role: 'user',
                    content: [
                      { type: 'text', text: userPrompt },
                      { type: 'image_url', image_url: { url: resolvedImage.dataUrl } },
                    ],
                  }
                : { role: 'user', content: userPrompt },
            ],
            response_format: { type: 'json_object' },
            max_tokens: maxTokens,
            temperature: 0.7,
          }),
          signal: AbortSignal.timeout(35000),
        });
      } catch (fetchErr: any) {
        if (fetchErr.name === 'TimeoutError' || fetchErr.message?.includes('aborted')) {
          throw new Error(`Tiempo de espera agotado al conectar con ${setting.provider}. Verifica tu red o intenta de nuevo.`);
        }
        throw fetchErr;
      }

      if (!res.ok) {
        const errText = await res.text();
        let errMsg = errText;
        try {
          const parsed = JSON.parse(errText);
          errMsg = parsed.error?.message || errText;
        } catch {}
        throw new Error(`Error de ${setting.provider} (${res.status}): ${errMsg}`);
      }

      const data = await res.json();
      aiResultText = data.choices?.[0]?.message?.content || '{}';
    } else if (setting.provider === 'gemini') {
      const configuredModel = setting.modelName?.trim();
      const model = configuredModel || 'gemini-3-flash-preview';

      const callGemini = async (modelToCall: string) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelToCall}:generateContent?key=${encodeURIComponent(setting.apiKey)}`;
        return await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  { text: `${systemPrompt}\n\n${userPrompt}\n\nIMPORTANTE: Responde ÚNICAMENTE un JSON válido.` },
                  ...(resolvedImage
                    ? [
                        {
                          inline_data: {
                            mime_type: resolvedImage.mimeType,
                            data: resolvedImage.base64Data,
                          },
                        },
                      ]
                    : []),
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.7,
              maxOutputTokens: maxTokens,
            },
          }),
          signal: AbortSignal.timeout(35000),
        });
      };

      let res: Response;
      try {
        res = await callGemini(model);
      } catch (fetchErr: any) {
        if (fetchErr.name === 'TimeoutError' || fetchErr.message?.includes('aborted')) {
          // Attempt rapid fallback if primary model timed out
          if (model !== 'gemini-3-flash-preview') {
            console.warn(`Gemini model ${model} timed out. Attempting fallback to gemini-3-flash-preview...`);
            try {
              res = await callGemini('gemini-3-flash-preview');
            } catch {
              throw new Error(
                `El modelo '${model}' de Gemini tardó demasiado en responder. Te sugerimos cambiar al modelo 'gemini-3-flash-preview' o 'gemini-3.1-flash-lite' en la Configuración de IA.`
              );
            }
          } else {
            throw new Error('Tiempo de espera agotado con Google Gemini. Por favor intenta de nuevo.');
          }
        } else {
          throw fetchErr;
        }
      }

      // If requested model returns 503 (high demand) or 404 (retired/not found), attempt fallback to gemini-3-flash-preview
      if (!res.ok && (res.status === 503 || res.status === 404) && model !== 'gemini-3-flash-preview') {
        console.warn(`Gemini model ${model} returned ${res.status}. Attempting fallback to gemini-3-flash-preview...`);
        try {
          const fallbackRes = await callGemini('gemini-3-flash-preview');
          if (fallbackRes.ok) {
            res = fallbackRes;
          }
        } catch (fallbackErr) {
          console.warn('Gemini fallback attempt failed:', fallbackErr);
        }
      }

      if (!res.ok) {
        const errText = await res.text();
        let errMsg = errText;
        try {
          const parsed = JSON.parse(errText);
          errMsg = parsed.error?.message || errText;
        } catch {}

        if (res.status === 503) {
          throw new Error(
            `El modelo '${model}' de Google Gemini está experimentando alta demanda en este momento. Te recomendamos seleccionar 'gemini-3-flash-preview' o 'gemini-3.1-flash-lite' en la Configuración de IA.`
          );
        } else if (res.status === 404) {
          throw new Error(
            `El modelo '${model}' no fue encontrado o ya no está disponible en la API de Google Gemini. Por favor cámbialo a 'gemini-3-flash-preview' en la Configuración de IA.`
          );
        } else if (res.status === 429) {
          throw new Error(
            `Límite de cuota excedido en Google Gemini (Error 429). Revisa tu cuota o cambia a 'gemini-3.1-flash-lite' en Configuración de IA.`
          );
        } else if (res.status === 401 || res.status === 403) {
          throw new Error(
            `Clave API de Gemini rechazada por Google (${res.status}): ${errMsg}. Por favor actualiza tu Clave API en Configuración de IA.`
          );
        } else {
          throw new Error(`Error de Google Gemini (${res.status}): ${errMsg}`);
        }
      }

      const data = await res.json();
      aiResultText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    } else if (setting.provider === 'anthropic') {
      const model = setting.modelName || 'claude-3-5-sonnet-20241022';
      let res: Response;
      try {
        res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': setting.apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            system: `${systemPrompt}\n\nIMPORTANTE: Responde ÚNICAMENTE un JSON válido sin explicaciones adicionales ni bloques de código markdown.`,
            messages: [
              resolvedImage
                ? {
                    role: 'user',
                    content: [
                      {
                        type: 'image',
                        source: {
                          type: 'base64',
                          media_type: resolvedImage.mimeType,
                          data: resolvedImage.base64Data,
                        },
                      },
                      { type: 'text', text: userPrompt },
                    ],
                  }
                : { role: 'user', content: userPrompt },
            ],
          }),
          signal: AbortSignal.timeout(35000),
        });
      } catch (fetchErr: any) {
        if (fetchErr.name === 'TimeoutError' || fetchErr.message?.includes('aborted')) {
          throw new Error('Tiempo de espera agotado al conectar con Anthropic Claude.');
        }
        throw fetchErr;
      }

      if (!res.ok) {
        const errText = await res.text();
        let errMsg = errText;
        try {
          const parsed = JSON.parse(errText);
          errMsg = parsed.error?.message || errText;
        } catch {}
        throw new Error(`Error de Anthropic (${res.status}): ${errMsg}`);
      }

      const data = await res.json();
      aiResultText = data.content?.[0]?.text || '{}';
    } else {
      throw new Error(`Proveedor de IA '${setting.provider}' aún no está implementado.`);
    }

    // Clean JSON formatting (remove markdown code fences if model wrapped response in ```json ... ```)
    let cleanedText = aiResultText.trim();
    if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    }

    let parsedResult = {};
    try {
      parsedResult = JSON.parse(cleanedText);
    } catch {
      parsedResult = { raw: aiResultText };
    }

    if (task === 'product_description') {
      const descResult = parsedResult as any;
      const attrs = descResult.suggestedAttributes || descResult.suggestedFragrances || [];
      parsedResult = {
        ...descResult,
        suggestedFragrances: attrs,
        suggestedAttributes: attrs,
      };
    }

    if (task === 'analyze_product_image') {
      const imgResult = parsedResult as any;
      const attrs = Array.isArray(imgResult.suggestedAttributes)
        ? imgResult.suggestedAttributes.filter((a: any) => typeof a === 'string' && a.trim())
        : [];
      const colors = Array.isArray(imgResult.suggestedColors)
        ? imgResult.suggestedColors
            .filter(
              (c: any) =>
                c &&
                typeof c.name === 'string' &&
                c.name.trim() &&
                typeof c.hex === 'string' &&
                /^#[0-9A-Fa-f]{6}$/.test(c.hex.trim())
            )
            .map((c: any) => ({ name: c.name.trim(), hex: c.hex.trim().toUpperCase() }))
        : [];
      parsedResult = {
        name: typeof imgResult.name === 'string' ? imgResult.name.trim() : '',
        description: typeof imgResult.description === 'string' ? imgResult.description.trim() : '',
        material: typeof imgResult.material === 'string' ? imgResult.material.trim() : '',
        suggestedAttributes: attrs,
        suggestedColors: colors,
      };
    }

    if (task === 'catalog_audit') {
      const auditResult = parsedResult as any;
      const validIds = new Set((payload?.products || []).map((p: any) => String(p.id)));
      const productMap = new Map<string, any>(
        (payload?.products || []).map((p: any) => [String(p.id), p])
      );
      const rawSuggestions = Array.isArray(auditResult.suggestions) ? auditResult.suggestions : [];
      const suggestions = rawSuggestions
        .filter((s: any) => s && validIds.has(String(s.productId)))
        .map((s: any) => {
          const orig = productMap.get(String(s.productId));
          return {
            productId: String(s.productId),
            productName: orig?.name || String(s.productName || ''),
            originalDescription: orig?.description || '',
            originalAttributes: Array.isArray(orig?.fragrances) ? orig.fragrances : [],
            severity: ['high', 'medium', 'low'].includes(s.severity) ? s.severity : 'medium',
            issues: Array.isArray(s.issues)
              ? s.issues.filter((i: any) => typeof i === 'string' && i.trim())
              : [],
            reason: typeof s.reason === 'string' ? s.reason.trim() : '',
            improvedDescription:
              typeof s.improvedDescription === 'string' ? s.improvedDescription.trim() : '',
            suggestedAttributes: Array.isArray(s.suggestedAttributes)
              ? s.suggestedAttributes.filter((a: any) => typeof a === 'string' && a.trim())
              : [],
            suggestedDiscountLabel:
              typeof s.suggestedDiscountLabel === 'string' && s.suggestedDiscountLabel.trim()
                ? s.suggestedDiscountLabel.trim()
                : null,
          };
        })
        .filter((s: any) => s.improvedDescription || s.suggestedAttributes.length > 0 || s.suggestedDiscountLabel);

      const rawScore = Number(auditResult.score);
      parsedResult = {
        score: Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 80,
        summary:
          typeof auditResult.summary === 'string' && auditResult.summary.trim()
            ? auditResult.summary.trim()
            : 'Auditoría editorial completada.',
        suggestions,
      };
    }

    if (task === 'social_kit') {
      const kit = parsedResult as any;
      parsedResult = {
        whatsappBroadcast:
          typeof kit.whatsappBroadcast === 'string' ? kit.whatsappBroadcast.trim() : '',
        whatsappStatusShort:
          typeof kit.whatsappStatusShort === 'string' ? kit.whatsappStatusShort.trim() : '',
        instagramCaption:
          typeof kit.instagramCaption === 'string' ? kit.instagramCaption.trim() : '',
        hashtags: Array.isArray(kit.hashtags)
          ? kit.hashtags
              .filter((h: any) => typeof h === 'string' && h.trim())
              .map((h: string) => (h.trim().startsWith('#') ? h.trim() : `#${h.trim().replace(/\s+/g, '')}`))
          : [],
      };
    }

    if (task === 'cover_image') {
      const artPrompt =
        (parsedResult as any).imagePrompt ||
        payload.userIdea ||
        'Horizontal high-end commercial editorial catalog photography with natural lighting clean negative space 35mm';
      const seed = typeof payload.seed === 'number' ? payload.seed : Math.floor(Math.random() * 10000000);
      let imageUrl = '';
      let engine = 'Flux';

      // 1. If OpenAI provider is active, attempt DALL-E 3
      if (setting.provider === 'openai' && setting.apiKey) {
        try {
          const dalleRes = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${setting.apiKey}`,
            },
            body: JSON.stringify({
              model: 'dall-e-3',
              prompt: `${artPrompt}. High-end commercial catalog photography, Kinfolk magazine style, horizontal landscape, 8k resolution, no typography, no text, no letters.`,
              n: 1,
              size: '1792x1024',
              quality: 'standard',
            }),
            signal: AbortSignal.timeout(30000),
          });

          if (dalleRes.ok) {
            const dalleData = await dalleRes.json();
            const tempUrl = dalleData.data?.[0]?.url;
            if (tempUrl) {
              try {
                const imgFetch = await fetch(tempUrl);
                if (imgFetch.ok) {
                  const buf = Buffer.from(await imgFetch.arrayBuffer());
                  imageUrl = `data:image/jpeg;base64,${buf.toString('base64')}`;
                  engine = 'DALL-E 3';
                } else {
                  imageUrl = tempUrl;
                }
              } catch {
                imageUrl = tempUrl;
              }
            }
          } else {
            console.warn('OpenAI DALL-E 3 returned error, falling back to Flux');
          }
        } catch (dalleErr) {
          console.warn('Error calling OpenAI DALL-E 3, falling back to Flux:', dalleErr);
        }
      }

      // 2. Fallback / Default: Pollinations Flux
      if (!imageUrl) {
        const cleanPrompt = encodeURIComponent(artPrompt.slice(0, 350));
        imageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1200&height=700&model=flux&nologo=true&seed=${seed}`;
        engine = 'Flux';
      }

      return NextResponse.json({
        success: true,
        result: {
          imageUrl,
          promptUsed: artPrompt,
          conceptTitle: (parsedResult as any).conceptTitle || 'Composición Editorial',
          aestheticSummary: (parsedResult as any).aestheticSummary || 'Composición visual editorial con iluminación natural suave',
          seed,
          engine,
        },
      });
    }

    return NextResponse.json({ success: true, result: parsedResult });
  } catch (error: unknown) {
    console.error('Error generating with AI:', error);
    const message = error instanceof Error ? error.message : 'Error al procesar con IA';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
