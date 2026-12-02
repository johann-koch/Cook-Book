import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
// Registers the install prompt listener before the browser fires it.
import './pwa/install';
import { requestPersistentStorage } from './storage/storage';
import { seedIfEmpty } from './db/seed';
import { initAppearance } from './settings/settings';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

// Before the first render, so the stored theme shows without a flash.
initAppearance();
void requestPersistentStorage();
void seedIfEmpty();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
