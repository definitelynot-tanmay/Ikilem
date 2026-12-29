import { lazy, Suspense } from 'react';
import type { Route } from './router';
import { LabProvider } from './store';

const ProfilePage = lazy(() => import('../features/profile/ProfilePage'));
const ExplorerPage = lazy(() => import('../features/explorer/ExplorerPage'));
const RetrospectivePage = lazy(() => import('../features/retrospective/RetrospectivePage'));

/**
 * Everything that needs the simulation: its state and its pages. App loads it
 * apart from the landing page and keeps it mounted afterwards, so the state
 * stays in memory when the reader goes back to the landing page.
 */
export default function Lab({ route }: { route: Route }) {
  return (
    <LabProvider>
      <Suspense fallback={null}>
        {route === '/profile' && <ProfilePage />}
        {route === '/simulation' && <ExplorerPage />}
        {route === '/retrospective' && <RetrospectivePage />}
      </Suspense>
    </LabProvider>
  );
}
