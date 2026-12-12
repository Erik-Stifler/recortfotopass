// src/app/PhotoContext.jsx
import { createContext, useContext, useState, useCallback } from 'react';

const PhotoContext = createContext(null);

const INITIAL_ADJUSTMENTS = {
  offsetX: 0,
  offsetY: 0,
  zoom: 100,
  brightness: 100,
  contrast: 100,
};

export function PhotoProvider({ children }) {
  const [originalImageUrl, setOriginalImageUrl] = useState('');
  const [aiImageUrl, setAiImageUrl] = useState('');
  const [adjustments, setAdjustments] = useState(INITIAL_ADJUSTMENTS);
  const [templateType, setTemplateType] = useState('mixed'); // 'mixed' | 'carnet6' | 'pasaporte4'
  const [toast, setToast] = useState(null);

  const activeImageUrl = aiImageUrl || originalImageUrl;

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const resetAdjustments = useCallback(() => {
    setAdjustments(INITIAL_ADJUSTMENTS);
  }, []);

  const resetAll = useCallback(() => {
    setOriginalImageUrl('');
    setAiImageUrl('');
    setAdjustments(INITIAL_ADJUSTMENTS);
    setTemplateType('mixed');
  }, []);

  return (
    <PhotoContext.Provider
      value={{
        originalImageUrl,
        setOriginalImageUrl,
        aiImageUrl,
        setAiImageUrl,
        activeImageUrl,
        adjustments,
        setAdjustments,
        resetAdjustments,
        templateType,
        setTemplateType,
        toast,
        showToast,
        resetAll,
      }}
    >
      {children}
    </PhotoContext.Provider>
  );
}

export function usePhotoStudio() {
  const ctx = useContext(PhotoContext);
  if (!ctx) throw new Error('usePhotoStudio debe usarse dentro de PhotoProvider');
  return ctx;
}