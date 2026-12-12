export function CameraView({ videoRef, isActive, error, onStart, onCapture }) {
  return (
    <div>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 12, background: '#111' }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ width: '100%', display: 'block', transform: 'scaleX(-1)' }}
        />
        {isActive && (
          <svg
            viewBox="0 0 100 120"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            <ellipse
              cx="50"
              cy="44"
              rx="18"
              ry="24"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <path
              d="M20 112 C22 84, 34 74, 50 74 C66 74, 78 84, 80 112"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
          </svg>
        )}
      </div>

      {error && <p style={{ color: '#b91c1c' }}>{error}</p>}

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button type="button" onClick={onStart}>
          {isActive ? 'Reiniciar cámara' : 'Abrir cámara'}
        </button>
        <button type="button" onClick={onCapture} disabled={!isActive}>
          Tomar foto
        </button>
      </div>
    </div>
  );
}