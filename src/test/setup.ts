import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { db } from '../db/db';
import { resetSettings } from '../settings/settings';

// The PWA virtual module only exists inside the Vite build pipeline.
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, () => {}],
    offlineReady: [false, () => {}],
    updateServiceWorker: async () => {},
  }),
}));

afterEach(async () => {
  cleanup();
  localStorage.clear();
  resetSettings();
  await Promise.all(db.tables.map((table) => table.clear()));
});
