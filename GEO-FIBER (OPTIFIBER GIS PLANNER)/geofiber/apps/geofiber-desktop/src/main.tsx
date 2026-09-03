import { createRoot } from 'react-dom/client';
import '@geofiber/ui/globals.css';
import { App } from '@geofiber/ui';

const el = document.getElementById('root');
if (!el) throw new Error('Root element #root not found');

createRoot(el).render(<App />);
