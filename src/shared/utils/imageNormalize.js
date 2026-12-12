// src/shared/utils/imageNormalize.js
export async function normalizeImageFile(fileOrDataUrl, maxSide = 1600, quality = 0.92) {
  return new Promise((resolve, reject) => {
    const img = new Image();

    const drawNormalized = () => {
      let { width, height } = img;
      if (width > maxSide || height > maxSide) {
        if (width >= height) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      resolve({
        dataUrl: canvas.toDataURL('image/jpeg', quality),
        width,
        height,
      });
    };

    img.onerror = () => reject(new Error('No se pudo procesar la imagen seleccionada.'));

    if (typeof fileOrDataUrl === 'string') {
      img.onload = drawNormalized;
      img.src = fileOrDataUrl;
    } else {
      const objectUrl = URL.createObjectURL(fileOrDataUrl);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        drawNormalized();
      };
      img.src = objectUrl;
    }
  });
}