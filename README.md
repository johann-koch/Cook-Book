# Cook Book

An offline-first recipe app (PWA) for phones, foldables, tablets and desktops. The interface is in German.

**Live app:** https://johann-koch.github.io/Cook-Book/

All data stays on your device (IndexedDB). There is no account, no server and no tracking.

## Features

- **Step-by-step recipes** with a servings scaler, cooking mode (screen stays on, step timers) and a cooking trainer that times your runs.
- **Cookbooks:** a recipe can be in any number of cookbooks. Favorites are a built-in cookbook.
- **Week plans:** pick cooking days and meals, add recipes by hand or fill the plan automatically.
- **Shopping list:** built from a week plan, with amounts scaled to the servings. You can tick items off and add your own.
- **AI import:** copy the built-in prompt into any AI chat together with a recipe text, then paste the answer back in.
- **Tags and nutrition per serving**, with filters in the recipe list.
- **Sharing and backup:** send a recipe, cookbook, week plan or shopping list as a single HTML file, which opens in any browser. You can also export and restore a full backup.
- **Settings:** themes (light, dark, warm, high contrast), any accent color, font size and alarm tones.

## Install on your device

- **Chrome, Edge or Android:** use the install icon in the address bar or the browser menu.
- **iPad or iPhone:** in Safari, tap Share, then **Add to Home Screen**.

## Development

Stack: React, TypeScript (strict), Vite, Tailwind CSS, Dexie (IndexedDB) and vite-plugin-pwa.

    npm install
    npm run dev          # local dev server
    npm run typecheck
    npm test             # unit tests (Vitest)
    npm run test:e2e     # build + browser tests on 6 screen sizes, screenshots in tests/e2e/shots/
    npm run build:pages  # production build for GitHub Pages

Architecture notes are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Deployment

Every push to `main` builds and deploys the app to GitHub Pages through GitHub Actions.
