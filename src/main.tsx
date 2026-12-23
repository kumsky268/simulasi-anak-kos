import {createRoot} from 'react-dom/client';
import {inject} from '@vercel/analytics';
import App from './App.tsx';
import {IS_NATIVE_CAPACITOR} from './config/support';
import './index.css';

if (import.meta.env.PROD && !IS_NATIVE_CAPACITOR) {
  inject();
}

createRoot(document.getElementById('root')!).render(<App />);
