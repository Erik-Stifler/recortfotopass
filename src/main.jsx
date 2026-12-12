// src/main.jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { PhotoProvider } from './app/PhotoContext';
import { router } from './app/routes';
import './index.css';
import './app/styles/print.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PhotoProvider>
      <RouterProvider router={router} />
    </PhotoProvider>
  </StrictMode>
);