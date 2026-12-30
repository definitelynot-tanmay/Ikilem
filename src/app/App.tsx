import { Suspense, useEffect, useState } from 'react';
import { LoadBoundary, lazyPage } from './LoadBoundary';
import { useRoute } from './router';
import { LandingPage } from '../features/landing/LandingPage';

// The simulation is split from the landing bundle, which needs none of it.
const loadLab = () => import('./Lab');
const Lab = lazyPage(loadLab);

/** How long the landing page has to itself before the simulation loads in the background. */
const PRELOAD_DELAY = 1500;

export function App() {
  const route = useRoute();
  const [opened, setOpened] = useState(route !== '/');
  if (route !== '/' && !opened) setOpened(true);

  useEffect(() => {
    if (opened) return;
    // A failed preload is no harm: opening a page asks again.
    const id = setTimeout(() => {
      loadLab().catch(() => undefined);
      import('../features/profile/ProfilePage').catch(() => undefined);
    }, PRELOAD_DELAY);
    return () => clearTimeout(id);
  }, [opened]);

  return (
    <>
      {route === '/' && <LandingPage />}
      {opened && (
        <LoadBoundary quiet={route === '/'}>
          <Suspense fallback={null}>
            <Lab route={route} />
          </Suspense>
        </LoadBoundary>
      )}
    </>
  );
}
