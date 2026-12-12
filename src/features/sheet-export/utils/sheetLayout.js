export const DPI = 300;
const CM_TO_INCH = 1 / 2.54;

export function cmToPx(cm) {
  return Math.round(cm * CM_TO_INCH * DPI);
}

export const SHEET_10X15 = {
  width: cmToPx(10),  // ~1181 px
  height: cmToPx(15), // ~1772 px
};

export const PHOTO_SIZES = {
  carnet: { width: cmToPx(3), height: cmToPx(4) },       // ~354 x 472 px
  pasaporte: { width: cmToPx(3.5), height: cmToPx(4.5) }, // ~413 x 531 px
};

export function getSlotsForMode(mode) {
  const c = PHOTO_SIZES.carnet;
  const p = PHOTO_SIZES.pasaporte;

  if (mode === 'pasaporte-4') {
    const gapX = Math.round((SHEET_10X15.width - p.width * 2) / 3);
    const gapY = Math.round((SHEET_10X15.height - p.height * 2) / 3);
    return [0, 1].flatMap((row) =>
      [0, 1].map((col) => ({
        x: gapX + col * (p.width + gapX),
        y: gapY + row * (p.height + gapY),
        w: p.width,
        h: p.height,
      }))
    );
  }

  // Por defecto: 6 fotos carnet (2 columnas x 3 filas)
  const gapX = Math.round((SHEET_10X15.width - c.width * 2) / 3);
  const gapY = Math.round((SHEET_10X15.height - c.height * 3) / 4);
  return [0, 1, 2].flatMap((row) =>
    [0, 1].map((col) => ({
      x: gapX + col * (c.width + gapX),
      y: gapY + row * (c.height + gapY),
      w: c.width,
      h: c.height,
    }))
  );
}