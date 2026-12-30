import { Suspense } from 'react';
import { LoadBoundary, lazyPage } from './LoadBoundary';
import type { Route } from './router';
import { LabProvider } from './store';

const ProfilePage = lazyPage(() => import('../features/profile/ProfilePage'));
const ExplorerPage = lazyPage(() => import('../features/explorer/ExplorerPage'));
const RetrospectivePage = lazyPage(() => import('../features/retrospective/RetrospectivePage'));

/**
 * Everything that needs the simulation: its state and its pages. App loads it
 * apart from the landing page and keeps it mounted afterwards, so the state
 * stays in memory when the reader goes back to the landing page.
 */
export default function Lab({ route }: { route: Route }) {
  return (
    <LabProvider>
      {/* Keyed, so a page that did not load leaves the others usable. */}
      <LoadBoundary key={route}>
        <Suspense fallback={null}>
          {route === '/profile' && <ProfilePage />}
          {route === '/simulation' && <ExplorerPage />}
          {route === '/retrospective' && <RetrospectivePage />}
        </Suspense>
      </LoadBoundary>
    </LabProvider>
  );
}
