// src/features/sheet-export/pdf15x10.js

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(bytes) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

// Empaqueta datos sin compresión dentro de un stream zlib válido para PDF /FlateDecode
function wrapDeflateStored(rawBytes) {
  const blocks = [];
  const maxBlock = 65535;
  let offset = 0;

  while (offset < rawBytes.length) {
    const len = Math.min(maxBlock, rawBytes.length - offset);
    const isFinal = offset + len === rawBytes.length ? 1 : 0;
    const nlen = ~len & 0xffff;

    const block = new Uint8Array(5 + len);
    block[0] = isFinal;
    block[1] = len & 0xff;
    block[2] = (len >>> 8) & 0xff;
    block[3] = nlen & 0xff;
    block[4] = (nlen >>> 8) & 0xff;
    block.set(rawBytes.subarray(offset, offset + len), 5);
    blocks.push(block);
    offset += len;
  }

  const bodyLen = blocks.reduce((acc, b) => acc + b.length, 0);
  const adler = adler32(rawBytes);

  // Header zlib (CMF=0x78, FLG=0x01) + bloques + Adler32 big-endian (4 bytes)
  const out = new Uint8Array(2 + bodyLen + 4);
  out[0] = 0x78;
  out[1] = 0x01;

  let pos = 2;
  for (const b of blocks) {
    out.set(b, pos);
    pos += b.length;
  }

  out[pos] = (adler >>> 24) & 0xff;
  out[pos + 1] = (adler >>> 16) & 0xff;
  out[pos + 2] = (adler >>> 8) & 0xff;
  out[pos + 3] = adler & 0xff;
  return out;
}

// Lee un PNG en memoria y extrae píxeles RGB sin pérdida
async function decodePngToRgb(pngDataUrl) {
  const res = await fetch(pngDataUrl);
  const pngBytes = new Uint8Array(await res.arrayBuffer());

  // Firma PNG: 89 50 4E 47 0D 0A 1A 0A
  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);
  let pos = 8;
  let width = 0;
  let height = 0;
  const idatChunks = [];

  while (pos + 12 <= pngBytes.length) {
    const length = view.getUint32(pos, false);
    const type = String.fromCharCode(
      pngBytes[pos + 4],
      pngBytes[pos + 5],
      pngBytes[pos + 6],
      pngBytes[pos + 7]
    );
    const dataStart = pos + 8;
    const dataEnd = dataStart + length;

    if (type === 'IHDR') {
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
    } else if (type === 'IDAT') {
      idatChunks.push(pngBytes.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }

    pos = dataEnd + 4; // +4 bytes CRC
  }

  // Usa DecompressionStream nativa del navegador para descomprimir el flujo IDAT (zlib)
  const idatTotal = idatChunks.reduce((acc, c) => acc + c.length, 0);
  const zlibStreamBytes = new Uint8Array(idatTotal);
  let zPos = 0;
  for (const c of idatChunks) {
    zlibStreamBytes.set(c, zPos);
    zPos += c.length;
  }

  const ds = new DecompressionStream('deflate');
  const writer = ds.writable.getWriter();
  writer.write(zlibStreamBytes);
  writer.close();
  const rawScanlines = new Uint8Array(await new Response(ds.readable).arrayBuffer());

  // Reconstruye filtro PNG (soporta tipo 0 y 1/2/3/4 básicos; para canvas 2D suele usar 0 o 2)
  const stride = width * 3;
  const rgbOut = new Uint8Array(width * height * 3);
  let inIdx = 0;

  for (let y = 0; y < height; y++) {
    const filterType = rawScanlines[inIdx++];
    const rowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const rawByte = rawScanlines[inIdx++];
      const a = x >= 3 ? rgbOut[rowStart + x - 3] : 0;
      const b = y > 0 ? rgbOut[prevRowStart + x] : 0;
      const c = x >= 3 && y > 0 ? rgbOut[prevRowStart + x - 3] : 0;

      let val = rawByte;
      if (filterType === 1) val = (rawByte + a) & 0xff;
      else if (filterType === 2) val = (rawByte + b) & 0xff;
      else if (filterType === 3) val = (rawByte + Math.floor((a + b) / 2)) & 0xff;
      else if (filterType === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        val = (rawByte + pr) & 0xff;
      }

      rgbOut[rowStart + x] = val;
    }
  }

  return { width, height, rgbBytes: rgbOut };
}

export async function create15x10PdfFromPngBlob(pngDataUrl) {
  const { width, height, rgbBytes } = await decodePngToRgb(pngDataUrl);
  const flateStream = wrapDeflateStored(rgbBytes);

  // 150 mm x 100 mm en puntos PDF (1 mm = 72 / 25.4 pt)
  const pageW = ((150 * 72) / 25.4).toFixed(2); // 425.20
  const pageH = ((100 * 72) / 25.4).toFixed(2); // 283.46

  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let totalLen = 0;

  const pushStr = (str) => {
    const bytes = encoder.encode(str);
    parts.push(bytes);
    totalLen += bytes.length;
  };

  const pushBytes = (bytes) => {
    parts.push(bytes);
    totalLen += bytes.length;
  };

  const startObj = (id) => {
    offsets[id] = totalLen;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n');

  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${flateStream.length} >>\nstream\n`
  );
  pushBytes(flateStream);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q\n`;
  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefOffset = totalLen;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  // Mantener referencia a crc32 si se requiere en validaciones posteriores
  void crc32;

  return new Blob(parts, { type: 'application/pdf' });
}