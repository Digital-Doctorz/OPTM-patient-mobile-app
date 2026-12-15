import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register the service worker so the app is installable on Android/desktop
// (and offers an offline shell). Production builds only — a dev SW would
// serve stale modules while developing. Guarded so unsupported browsers
// and insecure contexts simply skip it.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch((err) => console.warn('[OPTM] Service worker registration failed', err));
  });
}
