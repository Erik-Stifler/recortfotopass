// src/features/sheet-export/PrintPage.jsx
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Sliders,
  CheckCircle2,
  Circle,
  Maximize,
  Scissors,
  Sparkles,
  Printer,
  Download,
  FileImage,
  FileText,
  Share2,
  Smartphone,
} from 'lucide-react';
import { usePhotoStudio } from '../../app/PhotoContext';
import { create15x10PdfFromPngBlob } from './pdf15x10';

// Papel 4R (102 x 152 mm => 15.2 x 10.2 cm horizontal) a 300 DPI => 1824 x 1224 px
const SHEET_W = 1824;
const SHEET_H = 1224;
const CM_PX = 120; // 1 cm = 120 px @ 300 DPI (1 mm = 12 px)

// Dimensiones del visor de edición en EditionPage.jsx (600x800)
const EDITOR_W = 600;
const EDITOR_H = 800;

function getTemplateSlots(type) {
  const extra2mm = 0.2 * CM_PX; // +2 mm (+24 px a 300 DPI)

  const cW = 3 * CM_PX + extra2mm;   // 3.0 cm + 2 mm (384 px)
  const cH = 4 * CM_PX + extra2mm;   // 4.0 cm + 2 mm (504 px)
  const pW = 3.5 * CM_PX + extra2mm; // 3.5 cm + 2 mm (444 px)
  const pH = 4.5 * CM_PX + extra2mm; // 4.5 cm + 2 mm (564 px)

  if (type === 'carnet6') {
    const gapX = (SHEET_W - cW * 3) / 4;
    const gapY = (SHEET_H - cH * 2) / 3;
    return [0, 1].flatMap((r) =>
      [0, 1, 2].map((c) => ({
        x: gapX + c * (cW + gapX),
        y: gapY + r * (cH + gapY),
        w: cW,
        h: cH,
      }))
    );
  }

  if (type === 'pasaporte4') {
    const gapX = (SHEET_W - pW * 2) / 3;
    const gapY = (SHEET_H - pH * 2) / 3;
    return [0, 1].flatMap((r) =>
      [0, 1].map((c) => ({
        x: gapX + c * (pW + gapX),
        y: gapY + r * (pH + gapY),
        w: pW,
        h: pH,
      }))
    );
  }

  if (type === 'mixed33') {
    const gapY = Math.max(12, (SHEET_H - (cH + pH)) / 3);
    const carnetGapX = (SHEET_W - cW * 3) / 4;
    const pasaporteGapX = (SHEET_W - pW * 3) / 4;

    const carnets = [0, 1, 2].map((c) => ({
      x: carnetGapX + c * (cW + carnetGapX),
      y: gapY,
      w: cW,
      h: cH,
    }));

    const pasaportes = [0, 1, 2].map((c) => ({
      x: pasaporteGapX + c * (pW + pasaporteGapX),
      y: gapY * 2 + cH,
      w: pW,
      h: pH,
    }));

    return [...carnets, ...pasaportes];
  }

  // Opción A Mixta: 4 Carnet (izquierda 2x2) + 2 Pasaporte (derecha 1x2)
  const totalW = cW * 2 + pW;
  const gapX = (SHEET_W - totalW) / 4;
  const gapYCarnet = (SHEET_H - cH * 2) / 3;
  const gapYPasaporte = (SHEET_H - pH * 2) / 3;

  return [
    { x: gapX, y: gapYCarnet, w: cW, h: cH },
    { x: gapX * 2 + cW, y: gapYCarnet, w: cW, h: cH },
    { x: gapX, y: gapYCarnet * 2 + cH, w: cW, h: cH },
    { x: gapX * 2 + cW, y: gapYCarnet * 2 + cH, w: cW, h: cH },
    { x: gapX * 3 + cW * 2, y: gapYPasaporte, w: pW, h: pH },
    { x: gapX * 3 + cW * 2, y: gapYPasaporte * 2 + pH, w: pW, h: pH },
  ];
}

export default function PrintPage() {
  const { activeImageUrl, adjustments, templateType, setTemplateType, showToast } = usePhotoStudio();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const [printSrc, setPrintSrc] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeImageUrl) return;
    canvas.width = SHEET_W;
    canvas.height = SHEET_H;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, SHEET_W, SHEET_H);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const slots = getTemplateSlots(templateType || 'mixed');

      slots.forEach((slot) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(slot.x, slot.y, slot.w, slot.h);
        ctx.clip();

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%)`;

        const bleed1mm = 0.1 * CM_PX; // +1 mm (+12 px a 300 DPI) para eliminar filos blancos

        // Cubre ancho y alto del recuadro sin dejar espacio blanco a los costados
        const coverScale = Math.max(
          (slot.w + bleed1mm * 2) / img.width,
          (slot.h + bleed1mm * 2) / img.height
        );
        const scale = coverScale * (adjustments.zoom / 100);
        const drawW = img.width * scale;
        const drawH = img.height * scale;

        const offsetXInSlot = (adjustments.offsetX / EDITOR_W) * slot.w;
        // Sube ~1 mm (-12 px) para compensar el milímetro que faltaba hacia arriba
        const offsetYInSlot = (adjustments.offsetY / EDITOR_H) * slot.h - bleed1mm;

        const drawX = slot.x + (slot.w - drawW) / 2 + offsetXInSlot;
        const drawY = slot.y + (slot.h - drawH) / 2 + offsetYInSlot;

        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        // Guía de corte ultra fina y muy clara para que no se note al cortar
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(slot.x, slot.y, slot.w, slot.h);
      });

      setPrintSrc(canvas.toDataURL('image/png', 1.0));
    };
    img.src = activeImageUrl;
  }, [activeImageUrl, adjustments, templateType]);

  if (!activeImageUrl) {
    return <Navigate to="/captura" replace />;
  }

  function handleDownload(format) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const link = document.createElement('a');
    link.download = `fotocarnet-4r-152x102mm-300dpi.${format}`;
    link.href = canvas.toDataURL(mime, 1.0);
    link.click();
    showToast(`Plantilla 4R descargada en ${format.toUpperCase()} (300 DPI)`, 'success');
  }

  async function handleDownloadPdf() {
    const canvas = canvasRef.current;
    if (!canvas || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const pngDataUrl = canvas.toDataURL('image/png', 1.0);
      const pdfBlob = await create15x10PdfFromPngBlob(pngDataUrl);
      const url = URL.createObjectURL(pdfBlob);

      const link = document.createElement('a');
      link.download = 'fotocarnet-4r-152x102mm-alta-calidad.pdf';
      link.href = url;
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast('PDF 4R (152×102 mm) sin compresión listo para imprimir', 'success');
    } catch {
      handleDownload('png');
    } finally {
      setIsExportingPdf(false);
    }
  }

  async function handleShareToPrinterApp() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'fotocarnet-4r-152x102mm-300dpi.png', {
        type: 'image/png',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Plantilla Carnet y Pasaporte 4R (152x102 mm)',
          });
        } catch {
          // Usuario canceló compartir
        }
      } else {
        handleDownload('png');
      }
    }, 'image/png', 1.0);
  }

  function handlePrint() {
    window.print();
  }

  const options = [
    {
      id: 'mixed',
      tag: 'Opción A • Mixta',
      title: '4 Carnet + 2 Pasaporte',
      desc: '3x4 cm y 3.5x4.5 cm (+2 mm) en papel 4R',
    },
    {
      id: 'carnet6',
      tag: 'Opción B • Carnet',
      title: '6 Fotos Carnet (3x4 cm)',
      desc: 'Ideal para DNI, colegio, trámites (+2 mm)',
    },
    {
      id: 'pasaporte4',
      tag: 'Opción C • Pasaporte',
      title: '4 Fotos Pasaporte (3.5x4.5)',
      desc: 'Ideal para visa, pasaporte, brevete (+2 mm)',
    },
    {
      id: 'mixed33',
      tag: 'Opción D • Mixta 3+3',
      title: '3 Carnet + 3 Pasaporte'de los chamos,
      desc: '3 de 3x4 cm y 3 de 3.5x4.5 cm (+2 mm) en 4R',
    },
  ];

  return (
    <>
      <section className="no-print space-y-5">
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                3. Hoja Lista para Imprimir (Papel 4R • 152 × 102 mm Horizontal)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Calibrado para papel 4R (102×152 mm) a 300 DPI con compensación de +2 mm en cada lado.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/edicion')}
              className="text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-xl transition flex items-center gap-1"
            >
              <Sliders className="w-3.5 h-3.5" /> Ajustar Foto
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {options.map((opt) => {
              const selected = (templateType || 'mixed') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTemplateType(opt.id)}
                  className={`text-left p-3.5 rounded-2xl border-2 transition ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-extrabold uppercase ${
                        selected ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      {opt.tag}
                    </span>
                    {selected ? (
                      <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300" />
                    )}
                  </div>
                  <p className="font-bold text-sm text-slate-900">{opt.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="bg-slate-200/70 p-3 sm:p-5 rounded-2xl border border-slate-300 flex flex-col items-center justify-center">
            <div className="w-full max-w-xl bg-white shadow-xl rounded-lg overflow-hidden border border-slate-300">
              <canvas ref={canvasRef} className="w-full h-auto block" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-xs text-slate-600 font-medium">
              <span className="flex items-center gap-1">
                <Maximize className="w-3.5 h-3.5 text-blue-600" /> Papel 4R: 152×102 mm (15.2×10.2 cm)
              </span>
              <span className="flex items-center gap-1">
                <Scissors className="w-3.5 h-3.5 text-slate-500" /> Guías finas 0.5 px (+2 mm)
              </span>
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> 300 DPI (1824×1224 px) • Sin pérdida
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-6">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 active:scale-[0.99] text-white font-bold py-4 px-5 rounded-2xl shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2.5 text-base"
            >
              <FileText className="w-6 h-6" />
              <div className="text-left">
                <span className="block leading-tight">
                  {isExportingPdf ? 'Generando PDF...' : 'PDF 4R 152×102 mm (Máxima Nitidez)'}
                </span>
                <span className="block text-[11px] font-normal text-blue-100">
                  152×102 mm horizontal • Imagen PNG sin compresión
                </span>
              </div>
            </button>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="bg-slate-800 hover:bg-slate-900 active:scale-[0.99] text-white font-bold py-3.5 px-2 rounded-2xl shadow-md transition flex flex-col items-center justify-center gap-1 text-xs"
              >
                <Printer className="w-5 h-5 text-blue-300" />
                <span>Imprimir</span>
                <span className="text-[10px] font-normal text-slate-300">Navegador</span>
              </button>
              <button
                type="button"
                onClick={handleShareToPrinterApp}
                className="bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold py-3.5 px-2 rounded-2xl shadow-md transition flex flex-col items-center justify-center gap-1 text-xs"
              >
                <Share2 className="w-5 h-5" />
                <span>Enviar App</span>
                <span className="text-[10px] font-normal text-emerald-100">PNG 300 DPI</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('png')}
                className="bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-bold py-3.5 px-2 rounded-2xl shadow-md transition flex flex-col items-center justify-center gap-1 text-xs"
              >
                <FileImage className="w-5 h-5 text-blue-400" />
                <span>PNG</span>
                <span className="text-[10px] font-normal text-slate-400">Sin pérdida</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('jpg')}
                className="bg-slate-100 hover:bg-slate-200 active:scale-[0.99] text-slate-800 border border-slate-300 font-bold py-3.5 px-2 rounded-2xl transition flex flex-col items-center justify-center gap-1 text-xs"
              >
                <Download className="w-5 h-5 text-emerald-600" />
                <span>JPG</span>
                <span className="text-[10px] font-normal text-slate-500">1824×1224</span>
              </button>
            </div>
          </div>

          <div className="mt-5 bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
            <Smartphone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Prueba con regla en tu papel 4R (102×152 mm):</p>
              <p className="mt-0.5 text-amber-800">
                Imprime en <strong>10×15 cm / 4R horizontal</strong> con papel fotográfico brillante y mide cada recuadro: si el lado corto queda exacto con <strong>+2 mm</strong>, revisa también el lado largo para ver si necesita un ajuste proporcional o si ya quedó a tu medida.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Área exclusiva para impresión 152mm x 102mm (4R horizontal) */}
      {printSrc && (
        <div id="print-area" className="hidden">
          <img src={printSrc} alt="Plantilla FotoCarnet 4R 152x102mm" />
        </div>
      )}
    </>
  );
}
