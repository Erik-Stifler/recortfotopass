import { useSheetCanvas } from '../hooks/useSheetCanvas';

export function SheetPreview({ imageUrl, mode, onModeChange, framing }) {
  const { canvasRef, downloadSheet } = useSheetCanvas({ imageUrl, mode, framing });

  return (
    <div>
      <div className="no-print" style={{ marginBottom: 10 }}>
        <label>
          Formato de hoja 10×15 cm:{' '}
          <select value={mode} onChange={(e) => onModeChange(e.target.value)}>
            <option value="carnet-6">6 fotos Carnet (3×4 cm)</option>
            <option value="pasaporte-4">4 fotos Pasaporte (3.5×4.5 cm)</option>
          </select>
        </label>
      </div>

      <canvas
        ref={canvasRef}
        style={{ width: '100%', maxWidth: 420, height: 'auto', display: 'block', border: '1px solid #e5e7eb' }}
      />

      <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" onClick={() => downloadSheet()} disabled={!imageUrl}>
          Descargar JPG para app de impresora
        </button>
        <button type="button" onClick={() => window.print()} disabled={!imageUrl}>
          Imprimir
        </button>
      </div>
    </div>
  );
}