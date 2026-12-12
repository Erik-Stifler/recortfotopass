// src/features/ai-portrait/services/portraitAiService.js
import { buildFormalPortraitPrompt } from '../config/portraitPrompt';

export async function generateFormalPortrait(imageDataUrl, options = {}) {
  const prompt = buildFormalPortraitPrompt(options);

  const response = await fetch('/api/portrait', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageDataUrl, prompt }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.error || 'No se pudo procesar la foto con IA');
  }

  if (!data?.dataUrl) {
    throw new Error('La respuesta del servidor no incluyó la imagen');
  }

  return data.dataUrl;
}