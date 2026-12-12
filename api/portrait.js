// api/portrait.js
import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const { imageDataUrl, prompt } = req.body || {};

    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      return res.status(400).json({ error: 'Falta la imagen en formato dataUrl' });
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Formato de imagen base64 inválido' });
    }

    const mimeType = match[1];
    const base64Data = match[2];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'Falta GEMINI_API_KEY en las variables de entorno del servidor',
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        prompt ||
          'Convierte este retrato en una foto formal tipo carnet o pasaporte con fondo blanco puro (#FFFFFF), sin sombras duras, conservando el rostro e identidad intactos, textura natural de piel y terno oscuro formal con camisa blanca y corbata sobria.',
      ],
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
      },
    });

    const parts = response?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((p) => p.inlineData?.data);

    if (!imagePart) {
      return res.status(502).json({
        error: 'El modelo no devolvió una imagen procesada',
      });
    }

    const outMime = imagePart.inlineData.mimeType || 'image/png';
    const resultDataUrl = `data:${outMime};base64,${imagePart.inlineData.data}`;

    return res.status(200).json({ dataUrl: resultDataUrl });
  } catch (err) {
    console.error('Error en /api/portrait:', err);
    return res.status(500).json({
      error: err?.message || 'Error interno al procesar el retrato con IA',
    });
  }
}