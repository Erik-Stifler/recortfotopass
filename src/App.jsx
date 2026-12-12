// src/App.jsx
import { useState } from 'react';
import { DEFAULT_FRAMING } from './shared/types/photo.types';
import { useCamera } from './features/capture/hooks/useCamera';
import { CameraView } from './features/capture/components/CameraView';
import { GalleryPicker } from './features/capture/components/GalleryPicker';
import { FramingEditor } from './features/framing/components/FramingEditor';
import { SheetPreview } from './features/sheet-export/components/SheetPreview';

export default function App() {
  const camera = useCamera();
  const [photoUrl, setPhotoUrl] = useState('');
  const [framing, setFraming] = useState(DEFAULT_FRAMING);
  const [mode, setMode] = useState('carnet-6');

  function handleCapture() {
    const shot = camera.captureFrame();
    if (!shot) return;
    setPhotoUrl(shot.dataUrl);
    camera.stopCamera();
  }

  return (
    <main style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <h1 className="no-print">FotoCarnet Express</h1>

      <section className="no-print" style={{ marginBottom: 24 }}>
        <h2>1. Captura o galería</h2>
        <CameraView
          videoRef={camera.videoRef}
          isActive={camera.isActive}
          error={camera.error}
          onStart={camera.startCamera}
          onCapture={handleCapture}
        />
        <GalleryPicker
          onSelect={(img) => {
            setPhotoUrl(img.dataUrl);
            camera.stopCamera();
          }}
        />
      </section>

      <section className="no-print" style={{ marginBottom: 24 }}>
        <h2>2. Encuadre y ajustes</h2>
        <FramingEditor
          framing={framing}
          onChange={setFraming}
          onReset={() => setFraming(DEFAULT_FRAMING)}
        />
      </section>

      <section>
        <h2 className="no-print">3. Plantilla 10×15 cm</h2>
        <SheetPreview
          imageUrl={photoUrl}
          mode={mode}
          onModeChange={setMode}
          framing={framing}
        />
      </section>
    </main>
  );
}