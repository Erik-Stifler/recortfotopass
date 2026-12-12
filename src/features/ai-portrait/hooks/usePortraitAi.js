import { useState, useCallback } from 'react';
import { generateFormalPortrait } from '../services/portraitAiService';

export function usePortraitAi() {
  const [aiImageUrl, setAiImageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runPortraitAi = useCallback(async (sourceDataUrl, options) => {
    if (!sourceDataUrl) return;
    setLoading(true);
    setError('');
    try {
      const resultUrl = await generateFormalPortrait(sourceDataUrl, options);
      setAiImageUrl(resultUrl);
      return resultUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado en IA');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { aiImageUrl, setAiImageUrl, loading, error, runPortraitAi };
}