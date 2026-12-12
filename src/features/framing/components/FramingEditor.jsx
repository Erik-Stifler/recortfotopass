import { FRAMING_LIMITS } from '../types/framing.types';

export function FramingEditor({ framing, onChange, onReset }) {
  const update = (key, value) => onChange({ ...framing, [key]: Number(value) });

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <label>
        Zoom ({framing.zoom.toFixed(2)}x)
        <input
          type="range"
          min={FRAMING_LIMITS.zoom.min}
          max={FRAMING_LIMITS.zoom.max}
          step={FRAMING_LIMITS.zoom.step}
          value={framing.zoom}
          onChange={(e) => update('zoom', e.target.value)}
        />
      </label>

      <label>
        Mover horizontal ({framing.offsetX}px)
        <input
          type="range"
          min={FRAMING_LIMITS.offsetX.min}
          max={FRAMING_LIMITS.offsetX.max}
          step={FRAMING_LIMITS.offsetX.step}
          value={framing.offsetX}
          onChange={(e) => update('offsetX', e.target.value)}
        />
      </label>

      <label>
        Mover vertical ({framing.offsetY}px)
        <input
          type="range"
          min={FRAMING_LIMITS.offsetY.min}
          max={FRAMING_LIMITS.offsetY.max}
          step={FRAMING_LIMITS.offsetY.step}
          value={framing.offsetY}
          onChange={(e) => update('offsetY', e.target.value)}
        />
      </label>

      <label>
        Brillo ({framing.brightness}%)
        <input
          type="range"
          min={FRAMING_LIMITS.brightness.min}
          max={FRAMING_LIMITS.brightness.max}
          value={framing.brightness}
          onChange={(e) => update('brightness', e.target.value)}
        />
      </label>

      <label>
        Contraste ({framing.contrast}%)
        <input
          type="range"
          min={FRAMING_LIMITS.contrast.min}
          max={FRAMING_LIMITS.contrast.max}
          value={framing.contrast}
          onChange={(e) => update('contrast', e.target.value)}
        />
      </label>

      <button type="button" onClick={onReset}>
        Restablecer encuadre
      </button>
    </div>
  );
}