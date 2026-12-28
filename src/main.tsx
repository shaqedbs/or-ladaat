import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/app.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);

// Register PWA service worker (skip inside Electron file:// protocol)
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let hasReloadedForSw = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || hasReloadedForSw) return;
    hasReloadedForSw = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
