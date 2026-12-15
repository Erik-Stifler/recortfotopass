// src/features/sheet-export/pdf15x10.js

// 152 mm x 102 mm (papel 4R horizontal) en puntos PDF (1 mm = 2.83464567 pt)
const PAGE_W_PT = 152 * 2.83464567; // 430.8661 pt
const PAGE_H_PT = 102 * 2.83464567; // 289.1339 pt

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Extrae el encabezado IHDR y concatena los bloques IDAT de un PNG RGB de 8 bits
 * para incrustarlo como stream FlateDecode nativo en el PDF sin pérdida de calidad.
 */
function parsePngForPdf(pngBytes) {
  const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (pngBytes[i] !== PNG_SIG[i]) {
      throw new Error('El archivo generado no es un PNG válido.');
    }
  }

  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 2;
  const idatChunks = [];
  let totalIdatLen = 0;

  while (offset < pngBytes.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const dataStart = offset + 8;

    if (type === 'IHDR') {
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
      bitDepth = pngBytes[dataStart + 8];
      colorType = pngBytes[dataStart + 9];
    } else if (type === 'IDAT') {
      const chunk = pngBytes.subarray(dataStart, dataStart + length);
      idatChunks.push(chunk);
      totalIdatLen += chunk.length;
    } else if (type === 'IEND') {
      break;
    }

    offset += 12 + length;
  }

  if (!width || !height || totalIdatLen === 0) {
    throw new Error('No se pudieron leer las dimensiones o datos IDAT del PNG.');
  }

  if (colorType !== 2 || bitDepth !== 8) {
    throw new Error(`Formato PNG no soportado directamente para PDF (colorType=${colorType}, bitDepth=${bitDepth}).`);
  }

  const idatData = new Uint8Array(totalIdatLen);
  let pos = 0;
  for (const chunk of idatChunks) {
    idatData.set(chunk, pos);
    pos += chunk.length;
  }

  return { width, height, bitDepth, idatData };
}

/**
 * Convierte un DataURL (PNG o RGBA) a un PNG RGB opaco de 8 bits sin canal alfa
 * para garantizar compatibilidad total con lectores PDF y controladores de impresora.
 */
async function ensureOpaqueRgbPngBytes(imageDataUrl) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0);

  const rgbPngUrl = canvas.toDataURL('image/png', 1.0);
  return dataUrlToUint8Array(rgbPngUrl);
}

/**
 * Genera un PDF de 1 página en formato horizontal 4R (152 mm x 102 mm)
 * incrustando el stream PNG sin re-compresión JPEG con pérdida.
 *
 * @param {string} pngDataUrl - DataURL de la plantilla generada en el canvas
 * @returns {Promise<Blob>} Blob del archivo PDF listo para descargar o imprimir
 */
export async function create15x10PdfFromPngBlob(pngDataUrl) {
  const rawBytes = dataUrlToUint8Array(pngDataUrl);

  let parsed;
  try {
    parsed = parsePngForPdf(rawBytes);
  } catch {
    // Si el canvas devolvió RGBA (colorType 6), lo normalizamos a RGB opaco (colorType 2)
    const rgbBytes = await ensureOpaqueRgbPngBytes(pngDataUrl);
    parsed = parsePngForPdf(rgbBytes);
  }

  const { width: imgW, height: imgH, bitDepth, idatData } = parsed;

  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let totalLength = 0;

  function pushString(str) {
    const encoded = encoder.encode(str);
    chunks.push(encoded);
    totalLength += encoded.length;
  }

  function pushBytes(bytes) {
    chunks.push(bytes);
    totalLength += bytes.length;
  }

  function startObject(objNum) {
    offsets[objNum] = totalLength;
    pushString(`${objNum} 0 obj\n`);
  }

  function endObject() {
    pushString('endobj\n');
  }

  // Cabecera PDF 1.4 con marcador binario
  pushString('%PDF-1.4\n');
  pushBytes(new Uint8Array([37, 226, 227, 207, 211, 10]));

  // Objeto 1: Catalog
  startObject(1);
  pushString('<< /Type /Catalog /Pages 2 0 R >>\n');
  endObject();

  // Objeto 2: Pages
  startObject(2);
  pushString('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n');
  endObject();

  // Objeto 3: Page (4R horizontal: 152 mm x 102 mm)
  startObject(3);
  pushString(
    `<< /Type /Page /Parent 2 0 R ` +
      `/MediaBox [0 0 ${PAGE_W_PT.toFixed(4)} ${PAGE_H_PT.toFixed(4)}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> ` +
      `/Contents 5 0 R >>\n`
  );
  endObject();

  // Objeto 4: Image XObject con predictor PNG (FlateDecode sin pérdida)
  startObject(4);
  pushString(
    `<< /Type /XObject /Subtype /Image ` +
      `/Width ${imgW} /Height ${imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent ${bitDepth} ` +
      `/Filter /FlateDecode ` +
      `/DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent ${bitDepth} /Columns ${imgW} >> ` +
      `/Length ${idatData.length} >>\nstream\n`
  );
  pushBytes(idatData);
  pushString('\nendstream\n');
  endObject();

  // Objeto 5: Content stream escalando la imagen exactamente a 152 mm x 102 mm
  const contentStream = `q\n${PAGE_W_PT.toFixed(4)} 0 0 ${PAGE_H_PT.toFixed(4)} 0 0 cm\n/Im0 Do\nQ\n`;
  startObject(5);
  pushString(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\n`);
  endObject();

  // Tabla de referencias cruzadas (xref)
  const xrefOffset = totalLength;
  pushString('xref\n0 6\n');
  pushString('0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushString(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushString(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}
