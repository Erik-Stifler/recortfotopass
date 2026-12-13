// src/features/ai-portrait/EditionPage.jsx
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Wand2, Undo2, Move, ArrowRight, CheckCircle2, Sparkles, AlertTriangle, Zap } from 'lucide-react';
import { usePhotoStudio } from '../../app/PhotoContext';
import { generateFormalPortrait } from './services/portraitAiService';
import { enhancePhotoLocal } from '../ai-enhance/enhancePhotoLocal';
import { enhanceWithBrowserAi } from '../ai-enhance/superResAiBrowser';

export default function EditionPage() {
  const {
    originalImageUrl,
    aiImageUrl,
    setAiImageUrl,
    activeImageUrl,
    adjustments,
    setAdjustments,
    resetAdjustments,
    showToast,
  } = usePhotoStudio();

  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0 });
  const [suitStyle, setSuitStyle] = useState(
    'terno azul marino oscuro formal, camisa blanca impecable y corbata azul oscuro'
  );
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingEnhance, setLoadingEnhance] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [enhanceAmount, setEnhanceAmount] = useState(0.45);

  const isBusy = loadingAi || loadingEnhance;

  // Redibujar canvas cada vez que cambia imagen o sliders
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeImageUrl) return;
    canvas.width = 600;
    canvas.height = 800;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%)`;
      const baseScale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const scale = baseScale * (adjustments.zoom / 100);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const x = (canvas.width - drawW) / 2 + adjustments.offsetX;
      const y = (canvas.height - drawH) / 2 + adjustments.offsetY;
      ctx.drawImage(img, x, y, drawW, drawH);
      ctx.restore();
    };
    img.src = activeImageUrl;
  }, [activeImageUrl, adjustments]);

  if (!originalImageUrl) {
    return <Navigate to="/captura" replace />;
  }

  function handlePointerDown(e) {
    dragRef.current = {
      dragging: true,
      startX: e.clientX - adjustments.offsetX,
      startY: e.clientY - adjustments.offsetY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e) {
    if (!dragRef.current.dragging) return;
    setAdjustments((prev) => ({
      ...prev,
      offsetX: Math.round(e.clientX - dragRef.current.startX),
      offsetY: Math.round(e.clientY - dragRef.current.startY),
    }));
  }

  function handlePointerUp(e) {
    dragRef.current.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  async function handleApplyAi() {
    setLoadingAi(true);
    setStatusMessage('Colocando terno formal, corbata y fondo blanco puro (#FFFFFF)');
    try {
      const resultUrl = await generateFormalPortrait(originalImageUrl, { suitTone: suitStyle });
      setAiImageUrl(resultUrl);
      resetAdjustments();
      showToast('Terno formal y fondo blanco aplicados con éxito', 'success');
    } catch (err) {
      showToast(err.message || 'No se pudo procesar con IA. Revisa tu conexión o API.', 'error');
    } finally {
      setLoadingAi(false);
      setStatusMessage('');
    }
  }

  async function handleQuickEnhance() {
    const sourceUrl = aiImageUrl || activeImageUrl || originalImageUrl;
    if (!sourceUrl || isBusy) return;

    setLoadingEnhance(true);
    setStatusMessage('Aplicando realce rápido y ligero de nitidez...');
    try {
      const enhancedUrl = await enhancePhotoLocal(sourceUrl, {
        amount: enhanceAmount,
        maxDimension: 1600,
      });
      setAiImageUrl(enhancedUrl);
      resetAdjustments();
      showToast('Calidad y nitidez mejoradas rápido sin lag', 'success');
    } catch {
      showToast('No se pudo aplicar el realce rápido.', 'error');
    } finally {
      setLoadingEnhance(false);
      setStatusMessage('');
    }
  }

  async function handleHeavySuperResAi() {
    const sourceUrl = aiImageUrl || activeImageUrl || originalImageUrl;
    if (!sourceUrl || isBusy) return;

    setLoadingEnhance(true);
    setStatusMessage('Ejecutando modelo pesado en navegador (puede tardar o laggear)...');
    try {
      const { url, mode } = await enhanceWithBrowserAi(sourceUrl, (msg) => {
        setStatusMessage(msg);
      });
      setAiImageUrl(url);
      resetAdjustments();
      if (mode === 'ai-sr') {
        showToast('Superresolución IA ×2 aplicada', 'success');
      } else {
        showToast('Se aplicó el realce rápido como respaldo', 'success');
      }
    } catch {
      showToast('No se pudo completar la superresolución IA.', 'error');
    } finally {
      setLoadingEnhance(false);
      setStatusMessage('');
    }
  }

  return (
    <section className="space-y-5">
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              2. Terno Formal, Calidad y Fondo Blanco
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Aplica terno formal, mejora la nitidez de forma rápida o ajusta el encuadre manualmente.
            </p>
          </div>

          {aiImageUrl && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Edición IA Lista
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Visor de recorte táctil */}
          <div className="md:col-span-6 flex flex-col items-center">
            <div className="relative w-full max-w-[280px] aspect-[3/4] bg-white rounded-2xl overflow-hidden shadow-md border-2 border-slate-300 select-none">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="w-full h-full object-contain cursor-move touch-none"
              />

              <div className="absolute inset-0 pointer-events-none border border-blue-500/30">
                <div className="w-full h-1/3 border-b border-dashed border-blue-400/40" />
                <div className="w-full h-1/3 border-b border-dashed border-blue-400/40" />
              </div>

              {isBusy && (
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-white p-5 text-center z-20">
                  <div className="ai-scan-bar" />
                  <div className="w-12 h-12 border-4 border-blue-400 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="font-bold text-base">
                    {loadingAi ? 'Procesando con IA...' : 'Mejorando calidad...'}
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    {statusMessage || 'Procesando imagen...'}
                  </p>
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
              <Move className="w-3.5 h-3.5" /> Arrastra la foto para centrar el rostro
            </p>
          </div>

          {/* Controles IA, calidad y manuales */}
          <div className="md:col-span-6 space-y-5">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-200/80 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-blue-900">
                Vestimenta Formal con IA
              </label>
              <select
                value={suitStyle}
                onChange={(e) => setSuitStyle(e.target.value)}
                className="w-full bg-white border border-blue-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="terno azul marino oscuro formal, camisa blanca impecable y corbata azul oscuro">
                  Terno Azul Marino + Corbata (Clásico)
                </option>
                <option value="terno negro elegante formal, camisa blanca impecable y corbata negra o gris oscura">
                  Terno Negro + Corbata Oscura
                </option>
                <option value="terno gris carbón ejecutivo, camisa blanca y corbata sobria">
                  Terno Gris Ejecutivo + Corbata
                </option>
                <option value="saco blazer negro formal femenino sobre blusa blanca elegante">
                  Saco Blazer Formal Dama + Blusa Blanca
                </option>
              </select>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleApplyAi}
                className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg shadow-blue-600/30 transition flex items-center justify-center gap-2 text-sm sm:text-base disabled:opacity-50"
              >
                <Wand2 className="w-5 h-5" />
                <span>{loadingAi ? 'Aplicando IA...' : 'Aplicar Terno y Fondo Blanco con IA'}</span>
              </button>

              {/* Opción 1: Realce Rápido y Ligero (Recomendada para no laggear) */}
              <div className="pt-3 border-t border-blue-200/70 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    Mejorar Calidad Rápida (Recomendado / Sin lag)
                  </span>
                  <span className="font-semibold text-emerald-700">
                    {Math.round(enhanceAmount * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.15"
                  max="1.0"
                  step="0.05"
                  value={enhanceAmount}
                  onChange={(e) => setEnhanceAmount(Number(e.target.value))}
                  className="w-full"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleQuickEnhance}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold py-3 px-4 rounded-2xl shadow-md transition flex items-center justify-center gap-2 text-xs sm:text-sm disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {loadingEnhance
                      ? 'Mejorando Calidad...'
                      : 'Mejorar Calidad y Nitidez (Rápido y Gratis)'}
                  </span>
                </button>
              </div>

              {/* Opción 2: Superresolución IA Pesada marcada en rojo */}
              <div className="pt-3 border-t border-red-200 bg-red-50/80 p-3 rounded-2xl border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-red-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    Superresolución IA ×2 (Pesada • Puede laggear y demorar)
                  </span>
                  <span className="text-[10px] font-bold uppercase bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 rounded-full shrink-0">
                    Pesado
                  </span>
                </div>
                <p className="text-[11px] text-red-700 leading-snug">
                  Descarga y ejecuta un modelo neuronal pesado en tu laptop. Úsalo solo si necesitas escalar ×2 y tu equipo lo soporta.
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleHeavySuperResAi}
                  className="w-full bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center gap-2 text-xs disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {loadingEnhance
                      ? 'Procesando modo pesado...'
                      : 'Superresolución IA ×2 (Modo Pesado / Lento)'}
                  </span>
                </button>
              </div>

              {aiImageUrl && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setAiImageUrl('')}
                  className="w-full bg-white hover:bg-slate-100 text-slate-700 font-semibold py-2 px-3 rounded-xl border border-slate-200 text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Volver a la foto original
                </button>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Ajustes Manuales de Encuadre y Luz
                </span>
                <button
                  type="button"
                  onClick={resetAdjustments}
                  className="text-xs text-blue-600 font-semibold hover:underline"
                >
                  Restablecer
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Zoom / Acercamiento</span>
                  <span>{adjustments.zoom}%</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="250"
                  value={adjustments.zoom}
                  onChange={(e) => setAdjustments((p) => ({ ...p, zoom: Number(e.target.value) }))}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Brillo</span>
                  <span>{adjustments.brightness}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="150"
                  value={adjustments.brightness}
                  onChange={(e) =>
                    setAdjustments((p) => ({ ...p, brightness: Number(e.target.value) }))
                  }
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Contraste</span>
                  <span>{adjustments.contrast}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="150"
                  value={adjustments.contrast}
                  onChange={(e) =>
                    setAdjustments((p) => ({ ...p, contrast: Number(e.target.value) }))
                  }
                  className="w-full"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/impresion')}
              className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold py-4 px-5 rounded-2xl shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 text-base"
            >
              <span>Generar Plantilla para Imprimir</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}