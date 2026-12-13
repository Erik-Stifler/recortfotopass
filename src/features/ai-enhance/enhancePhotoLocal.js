// src/features/ai-enhance/enhancePhotoLocal.js

/**
 * Mejora nitidez y claridad local en el navegador sin costo ni límites externos,
 * conservando la identidad facial y el fondo formal.
 * @param {string} imageUrl - URL o DataURL de la foto base
 * @param {object} options - { amount: number (0..1.5), maxDimension: number }
 * @returns {Promise<string>} DataURL PNG de alta calidad
 */
export async function enhancePhotoLocal(imageUrl, options = {}) {
  const { amount = 0.45, maxDimension = 1800 } = options;

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageUrl;
  });

  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const srcData = ctx.getImageData(0, 0, width, height);
  const src = srcData.data;
  const outData = ctx.createImageData(width, height);
  const dst = outData.data;

  // Kernel de realce suave (evita halos exagerados en piel y bordes de traje)
  const k = Math.max(0, Math.min(0.8, amount * 0.5));
  const centerWeight = 1 + 4 * k;

  const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

  for (let y = 0; y < height; y++) {
    const yPrev = y > 0 ? y - 1 : 0;
    const yNext = y < height - 1 ? y + 1 : height - 1;

    for (let x = 0; x < width; x++) {
      const xPrev = x > 0 ? x - 1 : 0;
      const xNext = x < width - 1 ? x + 1 : width - 1;

      const idx = (y * width + x) * 4;
      const idxTop = (yPrev * width + x) * 4;
      const idxBot = (yNext * width + x) * 4;
      const idxLeft = (y * width + xPrev) * 4;
      const idxRight = (y * width + xNext) * 4;

      for (let c = 0; c < 3; c++) {
        const sharpened =
          src[idx + c] * centerWeight -
          k * (src[idxTop + c] + src[idxBot + c] + src[idxLeft + c] + src[idxRight + c]);
        dst[idx + c] = clampByte(sharpened);
      }

      dst[idx + 3] = src[idx + 3];
    }
  }

  ctx.putImageData(outData, 0, 0);

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = width;
  finalCanvas.height = height;
  const fCtx = finalCanvas.getContext('2d');
  fCtx.imageSmoothingEnabled = true;
  fCtx.imageSmoothingQuality = 'high';
  fCtx.filter = 'contrast(104%) brightness(102%)';
  fCtx.drawImage(workCanvas, 0, 0);

  return finalCanvas.toDataURL('image/png', 1.0);
}