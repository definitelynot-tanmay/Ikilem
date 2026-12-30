import { Component, lazy, useState, type ComponentType, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import styles from '../ui/ui.module.css';

/** The code of a page could not be fetched: no connection, or a file a newer version replaced. */
export class LoadError extends Error {}

/** A page loaded on demand, whose failure to load LoadBoundary can explain. */
export function lazyPage<P>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(() => load().catch((cause: unknown) => {
    throw new LoadError('page code did not load', { cause });
  }));
}

interface Props {
  children: ReactNode;
  /** Show nothing instead: the landing page is on screen and needs none of this. */
  quiet?: boolean;
}

/** Shows a way on when a page did not load. Any other error passes through. */
export class LoadBoundary extends Component<Props, { error: unknown }> {
  state = { error: null as unknown };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (error === null) return this.props.children;
    if (!(error instanceof LoadError)) throw error;
    return this.props.quiet ? null : <LoadFailed />;
  }
}

function LoadFailed() {
  const [offline, setOffline] = useState(false);
  // Reload rather than import again: browsers may remember a failed import, and
  // after an update only a fresh page knows the new file names. Offline, a
  // reload would end on the browser's own error page.
  const retry = () => {
    if (navigator.onLine) window.location.reload();
    else setOffline(true);
  };
  return (
    <main className={styles.loadFailed}>
      <div role="alert">
        <h1 className="display">This page did not load.</h1>
        <p>The connection may have dropped, or the site was just updated. What you have done so far is kept in this browser.</p>
        {offline && <p>You are still offline. Try again once you are connected.</p>}
      </div>
      <div className={styles.loadActions}>
        <Button primary onClick={retry}>Try again</Button>
        <a href="#home" className="caps hairline-link">Back to the start</a>
      </div>
    </main>
  );
}
