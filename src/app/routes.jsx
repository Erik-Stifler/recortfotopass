// src/app/routes.jsx
import { createBrowserRouter, Navigate } from 'react-router-dom';
import StudioLayout from './StudioLayout';
import CapturePage from '../features/capture/CapturePage';
import EditionPage from '../features/ai-portrait/EditionPage';
import PrintPage from '../features/sheet-export/PrintPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <StudioLayout />,
    children: [
      { index: true, element: <Navigate to="/captura" replace /> },
      { path: 'captura', element: <CapturePage /> },
      { path: 'edicion', element: <EditionPage /> },
      { path: 'impresion', element: <PrintPage /> },
    ],
  },
]);