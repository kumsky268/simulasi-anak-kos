import {createRoot} from 'react-dom/client';
import {Analytics} from '@vercel/analytics/react';
import App from './App.tsx';
import {IS_NATIVE_CAPACITOR} from './config/support';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    {import.meta.env.PROD && !IS_NATIVE_CAPACITOR && <Analytics />}
  </>
);
