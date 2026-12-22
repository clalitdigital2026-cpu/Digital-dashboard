import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { categories, findProduct, loadSettings, productsOf, saveSettings } from './data';
import type { Settings } from './data/types';
import { Backdrop } from './components/Backdrop';
import { Gallery, type GalleryHandle } from './components/Gallery';
import { ProductPage } from './components/ProductPage';
import { SettingsPanel } from './components/SettingsPanel';
import { SharedDefs } from './icons/categories';
import { useAttract } from './hooks/useAttract';
import { useStage } from './hooks/useStage';

/** #/category or #/category/product, so a refresh at the booth returns to the same place. */
const readHash = () => {
  const [categoryId, productId] = location.hash.replace(/^#\/?/, '').split('/');
  const index = categories.findIndex((c) => c.id === categoryId);
  const product = findProduct(productId);
  return { index: Math.max(0, index), productId: product?.categoryId === categoryId ? product.id : null };
};

const writeHash = (path: string) => {
  try {
    history.replaceState(null, '', `#/${path}`);
  } catch {
    /* some file:// contexts refuse; deep links are a convenience only */
  }
};

export default function App() {
  const stage = useStage();
  const initial = useMemo(readHash, []);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [categoryIndex, setCategoryIndex] = useState(initial.index);
  const [productId, setProductId] = useState<string | null>(initial.productId);
  const [attract] = useAttract(settings.attractSeconds);
  const gallery = useRef<GalleryHandle>(null);
  const page = useRef<HTMLDivElement>(null);
  const portal = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);

  const product = findProduct(productId ?? undefined);
  const category = categories[categoryIndex];

  useEffect(() => {
    writeHash(product ? `${category.id}/${product.id}` : category.id);
  }, [category, product]);

  const openProduct = useCallback((id: string) => {
    const handle = gallery.current;
    if (!handle?.open(id, () => setProductId(id))) return;
    const from = handle.positionOf(id);
    if (!from || !portal.current) return;
    // The circle's pink ring keeps growing until the viewer has passed through it.
    gsap
      .timeline()
      .set(portal.current, { x: 960 + (from.x - 960) * 0.65, y: 540 + (from.y - 540) * 0.65, scale: 0.5, opacity: 0 })
      .to(portal.current, { opacity: 1, duration: 0.15 }, 0.42)
      .to(portal.current, { scale: 9, duration: 0.85, ease: 'power2.in' }, 0.42)
      .to(portal.current, { opacity: 0, duration: 0.3 }, 0.95);
  }, []);

  const closeProduct = useCallback(() => {
    if (leaving.current || !page.current) return;
    leaving.current = true;
    const id = productId;
    gsap.to(page.current, {
      opacity: 0,
      scale: 0.9,
      duration: 0.38,
      ease: 'power2.in',
      onComplete: () => {
        leaving.current = false;
        setProductId(null);
        gallery.current?.returnFrom(id);
      },
    });
  }, [productId]);

  const moveProduct = useCallback(
    (direction: 1 | -1) => {
      const list = productsOf(category.id);
      const i = list.findIndex((p) => p.id === productId);
      setProductId(list[(i + direction + list.length) % list.length].id);
    },
    [category, productId],
  );

  /* attract mode: back home, then walk through the categories */
  useEffect(() => {
    if (!attract) return;
    setSettingsOpen(false);
    if (productId) {
      closeProduct();
      return;
    }
    const timer = window.setInterval(() => gallery.current?.step(1), settings.attractRotateSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [attract, productId, closeProduct, settings.attractRotateSeconds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyS') {
        e.preventDefault();
        setSettingsOpen((v) => !v);
        return;
      }
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false);
        return;
      }
      const target = e.target as HTMLElement;
      if (target.matches('input, textarea')) return;
      const direction = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
      if (productId) {
        if (e.key === 'Escape') closeProduct();
        else if (direction) moveProduct(direction);
      } else if (direction) gallery.current?.step(direction);
    };
    const block = (e: Event) => e.preventDefault();
    window.addEventListener('keydown', onKey);
    window.addEventListener('contextmenu', block);
    window.addEventListener('dragstart', block);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('contextmenu', block);
      window.removeEventListener('dragstart', block);
    };
  }, [productId, settingsOpen, closeProduct, moveProduct]);

  return (
    <>
      <SharedDefs />
      <Backdrop warm={!!product} low={settings.quality === 'low'} />
      <main
        className="stage"
        style={{ width: stage.width, height: stage.height, transform: `scale(${stage.scale})` }}
      >
        <Gallery
          ref={gallery}
          initialIndex={initial.index}
          hidden={!!product}
          attract={attract && !product}
          onIndex={setCategoryIndex}
          onOpen={openProduct}
          onSettings={() => setSettingsOpen(true)}
        />
        {product && (
          <div className="page-shell" ref={page}>
            <ProductPage
              product={product}
              category={category}
              quality={settings.quality}
              onBack={closeProduct}
              onMove={moveProduct}
              onGo={setProductId}
            />
          </div>
        )}
        <div className="frame portal-frame" aria-hidden="true">
          <div className="portal" ref={portal} />
        </div>
        {settingsOpen && (
          <SettingsPanel
            settings={settings}
            onChange={(next) => {
              setSettings(next);
              saveSettings(next);
            }}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </main>
    </>
  );
}
