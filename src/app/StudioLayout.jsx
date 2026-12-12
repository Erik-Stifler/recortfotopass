// src/app/StudioLayout.jsx
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Camera, RotateCcw, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import { usePhotoStudio } from './PhotoContext';

export default function StudioLayout() {
  const { activeImageUrl, toast, resetAll, showToast } = usePhotoStudio();
  const location = useLocation();
  const navigate = useNavigate();

  const currentPath = location.pathname;
  const hasPhoto = Boolean(activeImageUrl);

  function handleReset() {
    resetAll();
    navigate('/captura');
    showToast('Listo para una nueva foto', 'info');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Toast flotante */}
      {toast && (
        <div className="no-print fixed top-4 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-md pointer-events-none transition-all">
          <div className="bg-slate-900 text-white px-4 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-700">
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />}
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-blue-400 shrink-0" />}
            <p className="text-sm font-medium leading-snug">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Barra Superior */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            
            <div>
              <h1 className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 leading-none">
               Foto <span className="text-blue-600">carnet</span> <span className="text-red-600">pasaporte</span>
              </h1>
              
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-red-600 bg-slate-100 hover:bg-red-50 px-3 py-2 rounded-xl transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Nueva Foto</span>
          </button>
        </div>

        {/* Navegación de 3 Pasos (/captura, /edicion, /impresion) */}
        <div className="bg-slate-50 border-t border-slate-100 px-4 py-2">
          <div className="max-w-4xl mx-auto grid grid-cols-3 gap-2 text-center">
            <button
              type="button"
              onClick={() => navigate('/captura')}
              className={`py-1.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                currentPath === '/captura'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 bg-white border border-slate-200 hover:border-blue-300'
              }`}
            >
              <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                currentPath === '/captura' ? 'bg-white/20' : 'bg-slate-100'
              }`}>1</span>
              <span>Captura</span>
            </button>

            <button
              type="button"
              disabled={!hasPhoto}
              onClick={() => navigate('/edicion')}
              className={`py-1.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                currentPath === '/edicion'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 bg-white border border-slate-200 disabled:opacity-50'
              }`}
            >
              <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                currentPath === '/edicion' ? 'bg-white/20' : 'bg-slate-100'
              }`}>2</span>
              <span>Terno IA</span>
            </button>

            <button
              type="button"
              disabled={!hasPhoto}
              onClick={() => navigate('/impresion')}
              className={`py-1.5 px-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                currentPath === '/impresion'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 bg-white border border-slate-200 disabled:opacity-50'
              }`}
            >
              <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                currentPath === '/impresion' ? 'bg-white/20' : 'bg-slate-100'
              }`}>3</span>
              <span>Imprimir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-5 pb-24">
        <Outlet />
      </main>
    </div>
  );
}