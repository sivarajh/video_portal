// First, so component styles win over the base rules.
import '@/styles/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { Providers } from '@/app/Providers';
import { preloadPages, router } from '@/app/router';
import { loadServices } from '@/services';
import { applyMotionTokens } from '@/styles/motion';

applyMotionTokens();
const services = await loadServices();
createRoot(document.getElementById('root')!).render(
  <StrictMode><Providers services={services}><RouterProvider router={router} /></Providers></StrictMode>,
);
preloadPages();
