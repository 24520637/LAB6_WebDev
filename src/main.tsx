import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initObservability } from './lib/observability';
import './styles.css';

initObservability();
const container = document.getElementById('root');
if (!container) throw new Error('Missing application root');
createRoot(container).render(<StrictMode><App /></StrictMode>);
