import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Only register service worker on standard web browsers (avoid stale cache inside Capacitor APK WebView)
try {
  const isCapacitorNative =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  if (!isCapacitorNative) {
    registerSW({ immediate: true });
  }
} catch {
  // Safe no-op if SW registration is unavailable
}

createRoot(document.getElementById('root')!).render(<App />);
