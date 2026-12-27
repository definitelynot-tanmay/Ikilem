import { useEffect, useRef } from 'react';
import type { GalleryHandle } from './createGallery';
import { galleryConfig, galleryResponsive } from '../../config/gallery';
import { GALLERY } from '../../config/images';

interface Props {
  className?: string;
  onReady?: (handle: GalleryHandle) => void;
}

/**
 * React wrapper. Mounts once; never re-renders the WebGL scene through React.
 * The scene and three.js load on demand, so the page's words come first and
 * pages without a gallery never download them.
 */
export function GalleryCanvas({ className, onReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const container = canvas.parentElement!;
    let handle: GalleryHandle | null = null;
    let cancelled = false;
    // Index labels are drawn to canvas: wait (bounded) for the mono font.
    const font = Promise.race([document.fonts.load('500 34px "JetBrains Mono"'), new Promise((r) => setTimeout(r, 1000))]).catch(() => undefined);
    Promise.all([import('./createGallery'), font])
      .then(([{ createGallery }]) => {
        if (cancelled) return;
        handle = createGallery(canvas, container, GALLERY, galleryConfig, galleryResponsive);
        readyRef.current?.(handle);
      })
      // The gallery is a backdrop: without it the heading and the way in still work.
      .catch((e) => console.warn('The gallery could not be shown.', e));
    return () => {
      cancelled = true;
      handle?.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
