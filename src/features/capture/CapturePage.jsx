
// src/features/capture/CapturePage.jsx
import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ImagePlus, RefreshCw, X, Sparkles } from 'lucide-react';
import { usePhotoStudio } from '../../app/PhotoContext';
import { normalizeImageFile } from '../../shared/utils/imageNormalize';

export default function CapturePage() {
  const { setOriginalImageUrl, setAiImageUrl, resetAdjustments, showToast } = usePhotoStudio();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  async function openCamera(mode = facingMode) {
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      });
    } catch {
      showToast('No se pudo abrir la cámara. Verifica permisos o sube desde galería.', 'error');
    }
  }

  function handleSwitchCamera() {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    openCamera(next);
  }

  function handleSnap() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 900;
    canvas.height = video.videoHeight || 1200;
    const ctx = canvas.getContext('2d');
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    stopStream();
    setOriginalImageUrl(dataUrl);
    setAiImageUrl('');
    resetAdjustments();
    navigate('/edicion');
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const normalized = await normalizeImageFile(file, 1600, 0.94);
      stopStream();
      setOriginalImageUrl(normalized.dataUrl);
      setAiImageUrl('');
      resetAdjustments();
      navigate('/edicion');
    } catch {
      showToast('Error al cargar la imagen seleccionada.', 'error');
    }
  }

  useEffect(() => () => stopStream(), []);

  return (
    <section className="space-y-5">
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-200/80">
        <div className="text-center max-w-md mx-auto mb-5">
          <h2 className="text-xl font-bold text-slate-900">1. Toma o sube la foto del cliente</h2>
          <p className="text-sm text-slate-500 mt-1">
            Asegúrate de que el rostro esté bien iluminado, mirando al frente y sin gorras ni lentes oscuros.
          </p>
        </div>

        {cameraOpen ? (
          <div className="relative w-full max-w-sm mx-auto aspect-[3/4] bg-slate-950 rounded-3xl overflow-hidden shadow-lg border-4 border-slate-800 mb-5">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
            />

            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-4">
              <div className="bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-full border border-white/20">
                Centra el rostro dentro de la guía
              </div>

              <svg
                viewBox="0 0 300 400"
                className="w-full h-full stroke-emerald-400/90 fill-none"
                strokeWidth="2.5"
                strokeDasharray="8 6"
              >
                <ellipse cx="150" cy="145" rx="68" ry="88" />
                <line x1="95" y1="138" x2="205" y2="138" strokeWidth="1.5" strokeDasharray="4 4" className="stroke-emerald-300/70" />
                <path d="M 35 390 C 35 290, 95 265, 150 265 C 205 265, 265 290, 265 390" />
              </svg>

              <div className="w-full flex items-center justify-center gap-4 pointer-events-auto pb-2">
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  title="Cambiar cámara"
                  className="p-3.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white transition"
                >
                  <RefreshCw className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={handleSnap}
                  className="w-16 h-16 rounded-full bg-white border-4 border-blue-500 shadow-xl flex items-center justify-center active:scale-95 transition"
                >
                  <div className="w-12 h-12 rounded-full bg-blue-600" />
                </button>
                <button
                  type="button"
                  onClick={stopStream}
                  title="Cerrar cámara"
                  className="p-3.5 rounded-full bg-red-500/80 hover:bg-red-600 backdrop-blur-md text-white transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
            <button
              type="button"
              onClick={() => openCamera(facingMode)}
              className="group relative overflow-hidden bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white p-6 rounded-3xl shadow-lg shadow-blue-600/25 transition flex flex-col items-center justify-center text-center gap-3"
            >
              <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center group-hover:scale-110 transition">
                <Camera className="w-9 h-9" />
              </div>
              <div>
                <span className="block font-bold text-lg">Abrir Cámara</span>
                <span className="block text-xs text-blue-100 mt-0.5">Tomar foto directo con guía facial</span>
              </div>
            </button>

            <label className="cursor-pointer group bg-slate-100 hover:bg-slate-200/80 active:scale-[0.99] border-2 border-dashed border-slate-300 hover:border-blue-500 text-slate-800 p-6 rounded-3xl transition flex flex-col items-center justify-center text-center gap-3">
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center text-blue-600 group-hover:scale-110 transition">
                <ImagePlus className="w-9 h-9" />
              </div>
              <div>
                <span className="block font-bold text-lg">Subir de Galería</span>
                <span className="block text-xs text-slate-500 mt-0.5">Elegir foto existente del teléfono</span>
              </div>
            </label>
          </div>
        )}
      </div>

      <div className="bg-blue-50/80 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-blue-900">
          <p className="font-bold">Flujo Ultra Rápido sin Computadora:</p>
          <p className="text-blue-800/90 mt-0.5">
            Toma la foto → La IA coloca el terno y fondo blanco puro → Se arma la hoja de 4 o 6 fotos lista para imprimir directo desde tu celular.
          </p>
        </div>
      </div>
    </section>
  );
}