// src/features/ai-enhance/superResAiBrowser.js
import { pipeline, env } from '@huggingface/transformers';
import { enhancePhotoLocal } from './enhancePhotoLocal';

// Usar modelos remotos de Hugging Face y guardarlos en caché del navegador
env.allowLocalModels = false;
env.useBrowserCache = true;

let upscalerPromise = null;

async function getUpscaler() {
  if (!upscalerPromise) {
    const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;
    upscalerPromise = pipeline(
      'image-to-image',
      'Xenova/swin2SR-classical-sr-x2-64',
      {
        device: hasWebGPU ? 'webgpu' : 'wasm',
        dtype: 'fp32',
      }
    );
  }
  return upscalerPromise;
}

/**
 * Redimensiona la imagen de entrada a un máximo seguro (ej. 640px) antes de pasar por Swin2SR x2,
 * evitando que celulares o PCs con poca RAM se congelen, y devuelve un PNG nítido de ~1280px.
 */
async function prepareInputDataUrl(imageUrl, maxInputSide = 640) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageUrl;
  });

  const scale = Math.min(1, maxInputSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  return canvas.toDataURL('image/png');
}

/**
 * Convierte el RawImage devuelto por Transformers.js a un DataURL PNG listo para <canvas>.
 */
function rawImageToDataUrl(rawImg) {
  const canvas = document.createElement('canvas');
  canvas.width = rawImg.width;
  canvas.height = rawImg.height;
  const ctx = canvas.getContext('2d');

  const imgData = ctx.createImageData(rawImg.width, rawImg.height);
  const dst = imgData.data;
  const src = rawImg.data;
  const channels = rawImg.channels || 3;

  for (let i = 0, p = 0; i < src.length; i += channels, p += 4) {
    dst[p] = src[i];
    dst[p + 1] = src[i + 1];
    dst[p + 2] = src[i + 2];
    dst[p + 3] = channels === 4 ? src[i + 3] : 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png', 1.0);
}

/**
 * Ejecuta Superresolución IA x2 gratis en el navegador.
 * Si el dispositivo falla por falta de memoria o red en la primera descarga,
 * cae automáticamente al realce local rápido para no interrumpir al usuario.
 */
export async function enhanceWithBrowserAi(imageUrl, onStatus) {
  try {
    onStatus?.('Cargando modelo IA en tu navegador (solo la primera vez)...');
    const upscaler = await getUpscaler();

    onStatus?.('Reconstruyendo nitidez y detalles del rostro...');
    const safeInputUrl = await prepareInputDataUrl(imageUrl, 640);
    const output = await upscaler(safeInputUrl);

    const rawResult = Array.isArray(output) ? output[0] : output;
    const upscaledDataUrl = rawImageToDataUrl(rawResult);

    // Toque final suave de micro-contraste para papel fotográfico glossy
    const polishedUrl = await enhancePhotoLocal(upscaledDataUrl, {
      amount: 0.25,
      maxDimension: 1800,
    });

    return { url: polishedUrl, mode: 'ai-sr' };
  } catch (err) {
    console.warn('Fallback a realce local rápido:', err);
    onStatus?.('Aplicando realce rápido de nitidez...');
    const fallbackUrl = await enhancePhotoLocal(imageUrl, {
      amount: 0.5,
      maxDimension: 1800,
    });
    return { url: fallbackUrl, mode: 'local-fallback' };
  }
}