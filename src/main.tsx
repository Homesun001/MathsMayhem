import {createRoot} from 'react-dom/client';
import 'katex/dist/katex.min.css';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Purge legacy v1 cache that could contain stale Vite dev chunks
    if ('caches' in window) {
      caches.delete('maths-mayhem-2-v1').catch(() => undefined);
    }
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker
      .register(swUrl, { scope: import.meta.env.BASE_URL })
      .then((reg) => reg.update().catch(() => undefined))
      .catch(() => {
        // Service worker registration optional in unsupported contexts
      });
  });
}
