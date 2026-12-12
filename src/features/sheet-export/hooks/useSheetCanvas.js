import { useEffect, useRef, useCallback } from 'react';
import { SHEET_10X15, getSlotsForMode } from '../utils/sheetLayout';

export function useSheetCanvas({ imageUrl, mode, framing }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = SHEET_10X15.width;
    canvas.height = SHEET_10X15.height;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!imageUrl) return;

    const img = new Image();
    img.onload = () => {
      const slots = getSlotsForMode(mode);

      slots.forEach((slot) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(slot.x, slot.y, slot.w, slot.h);
        ctx.clip();

        ctx.filter = `brightness(${framing.brightness}%) contrast(${framing.contrast}%)`;

        const baseScale = Math.max(slot.w / img.width, slot.h / img.height);
        const finalScale = baseScale * framing.zoom;
        const drawW = img.width * finalScale;
        const drawH = img.height * finalScale;
        const drawX = slot.x + (slot.w - drawW) / 2 + framing.offsetX;
        const drawY = slot.y + (slot.h - drawH) / 2 + framing.offsetY;

        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        ctx.strokeStyle = '#d1d5db';
        ctx.lineWidth = 2;
        ctx.strokeRect(slot.x, slot.y, slot.w, slot.h);
      });
    };
    img.src = imageUrl;
  }, [imageUrl, mode, framing]);

  const downloadSheet = useCallback((filename = 'plantilla-10x15.jpg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/jpeg', 0.96);
    link.click();
  }, []);

  return { canvasRef, downloadSheet };
}