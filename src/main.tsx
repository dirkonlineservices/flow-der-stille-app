import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async'; // NEU
import App, { preloadRoute } from './index.tsx';
import './index.css';
import { logSupabaseEnvStatus } from './lib/verifySupabaseEnv';
import { initConsentState } from './lib/tracking';

// Client-side environment verification for Supabase credentials and Google Consent Mode init
logSupabaseEnvStatus();
initConsentState();

const start = () => {
  // Statische Startseiten-Tags (für Agenten ohne JavaScript) räumen, Helmet setzt sie pro Seite neu
  document.querySelectorAll('[data-static-home]').forEach((el) => el.remove());

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </StrictMode>,
  );
};

// Erst den Programmteil der aktuellen Seite holen, dann rendern. Schlägt das fehl, trotzdem starten.
Promise.resolve()
  .then(() => preloadRoute(window.location.pathname))
  .then(start, start);
