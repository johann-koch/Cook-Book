import { DataPage } from './share/DataPage';
import { SettingsPage } from './settings/SettingsPage';
import { FileImportPage } from './share/FileImportPage';
import { ShoppingPage } from './shopping/ShoppingPage';
import { ShoppingStart } from './shopping/ShoppingStart';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { CookbookPage } from './library/CookbookPage';
import { FavoritesPage } from './library/FavoritesPage';
import { LibraryPage } from './library/LibraryPage';
import { StartPage } from './start/StartPage';
import { ImportPage } from './import/ImportPage';
import { PlanPage } from './plans/PlanPage';
import { PlansPage } from './plans/PlansPage';
import { CookMode } from './recipes/CookMode';
import { TrainerMode } from './trainer/TrainerMode';
import { RecipeEditorPage } from './recipes/RecipeEditor';
import { RecipePage } from './recipes/RecipePage';
import { RecipesPage } from './recipes/RecipesPage';
import { Page } from './ui/ui';
import { TimerProvider } from './timers/TimerContext';

export function App() {
  return (
    <HashRouter>
      <TimerProvider>
        <Routes>
          <Route path="/rezept/:id/kochen" element={<CookMode />} />
          <Route path="/rezept/:id/trainer" element={<TrainerMode />} />
          <Route element={<AppShell />}>
            <Route index element={<StartPage />} />
            <Route path="bibliothek" element={<LibraryPage />} />
            <Route path="rezepte" element={<RecipesPage />} />
            <Route path="kochbuch/:id" element={<CookbookPage />} />
            <Route path="favoriten" element={<FavoritesPage />} />
            <Route path="rezept/:id" element={<RecipePage />} />
            <Route path="rezept/:id/bearbeiten" element={<RecipeEditorPage />} />
            <Route path="rezept/neu" element={<RecipeEditorPage />} />
            <Route path="neu" element={<ImportPage />} />
            <Route path="plaene" element={<PlansPage />} />
            <Route path="plan/:id" element={<PlanPage />} />
            <Route path="plan/:id/einkauf" element={<ShoppingPage />} />
            <Route path="einkauf" element={<ShoppingStart />} />
            <Route path="datei" element={<FileImportPage />} />
            <Route path="daten" element={<DataPage />} />
            <Route path="einstellungen" element={<SettingsPage />} />
            <Route path="*" element={<Page>Seite nicht gefunden.</Page>} />
          </Route>
        </Routes>
      </TimerProvider>
    </HashRouter>
  );
}
