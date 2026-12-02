import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { CookbookPage } from './library/CookbookPage';
import { LibraryPage } from './library/LibraryPage';
import { CookMode } from './recipes/CookMode';
import { RecipePage } from './recipes/RecipePage';
import { RecipesPage } from './recipes/RecipesPage';
import { Page } from './ui/ui';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/rezept/:id/kochen" element={<CookMode />} />
        <Route element={<AppShell />}>
          <Route index element={<LibraryPage />} />
          <Route path="rezepte" element={<RecipesPage />} />
          <Route path="kochbuch/:id" element={<CookbookPage />} />
          <Route path="rezept/:id" element={<RecipePage />} />
          <Route path="*" element={<Page>Seite nicht gefunden.</Page>} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
