import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { requestPersistentStorage } from './storage/storage';
import { seedIfEmpty } from './db/seed';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

void requestPersistentStorage();
void seedIfEmpty();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
