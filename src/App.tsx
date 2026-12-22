import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { RotateCw } from 'lucide-react';
import { categories, findProduct, loadSettings, productsOf, saveSettings } from './data';
import type { Settings } from './data/types';
import { Backdrop } from './components/Backdrop';
import { Gallery, type GalleryHandle } from './components/Gallery';
import { ProductPage } from './components/ProductPage';
import { SettingsPanel } from './components/SettingsPanel';
import { SharedDefs } from './icons/categories';
import { lite } from './hooks/device';
import { useAttract } from './hooks/useAttract';
import { useStage } from './hooks/useStage';

/** #/category or #/category/product, so a refresh at the booth returns to the same place. */
const readHash = () => {
  const [categoryId, productId] = location.hash.replace(/^#\/?/, '').split('/');
  const index = categories.findIndex((c) => c.id === categoryId);
  const product = findProduct(productId);
  return { index: Math.max(0, index), productId: product?.categoryId === categoryId ? product.id : null };
};

/**
 * A back swipe must stay inside the gallery, also on a phone. An open product is its own history entry, so
 * back closes it, and the gallery keeps a spare entry under the visitor's feet for the same reason.
 */
type Entry = { at: 'product' | 'gallery' } | null;
const entry = (): Entry => history.state as Entry;

const writeHash = (path: string, push?: Entry) => {
  try {
    if (push) history.pushState(push, '', `#/${path}`);
    else history.replaceState(history.state, '', `#/${path}`);
  } catch {
    /* some file:// contexts refuse; deep links are a convenience only */
  }
};

export default function App() {
  const stage = useStage();
  /** A phone on its side is much wider than the frame, so its circles are larger and further apart. */
  const wide = lite && stage.width > 2150;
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
  const goingBack = useRef(false);
  const wasOpen = useRef(!!initial.productId);

  const product = findProduct(productId ?? undefined);
  const category = categories[categoryIndex];

  useEffect(() => {
    const opened = !!product && !wasOpen.current;
    wasOpen.current = !!product;
    writeHash(product ? `${category.id}/${product.id}` : category.id, opened ? { at: 'product' } : undefined);
  }, [category, product]);

  const openProduct = useCallback((id: string) => {
    const handle = gallery.current;
    if (!handle?.open(id, () => setProductId(id))) return;
    const from = handle.positionOf(id);
    // Growing a ring nine times over is a very large picture to keep in a phone's memory.
    if (!from || !portal.current || lite) return;
    // The circle's pink ring keeps growing until the viewer has passed through it.
    gsap
      .timeline()
      .set(portal.current, { x: 960 + (from.x - 960) * 0.65, y: 540 + (from.y - 540) * 0.65, scale: 0.5, opacity: 0 })
      .to(portal.current, { opacity: 1, duration: 0.15 }, 0.42)
      .to(portal.current, { scale: 9, duration: 0.85, ease: 'power2.in' }, 0.42)
      .to(portal.current, { opacity: 0, duration: 0.3 }, 0.95);
  }, []);

  const leaveProduct = useCallback(() => {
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

  /** The button does what the back gesture does, so the history never fills up with closed products. */
  const closeProduct = useCallback(() => {
    if (leaving.current || goingBack.current) return;
    if (entry()?.at !== 'product') {
      leaveProduct();
      return;
    }
    goingBack.current = true;
    history.back();
  }, [leaveProduct]);

  useEffect(() => {
    const arm = () => {
      if (!entry()) writeHash(product ? `${category.id}/${product.id}` : category.id, { at: 'gallery' });
    };
    const onPop = () => {
      goingBack.current = false;
      if (productId && entry()?.at !== 'product') {
        leaveProduct();
        return;
      }
      const next = readHash();
      // Forward, into a product of the category on screen.
      if (!productId && next.productId && categories[next.index] === category) {
        wasOpen.current = true;
        setProductId(next.productId);
      } else writeHash(product ? `${category.id}/${product.id}` : category.id);
      if (!productId) arm();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('pointerup', arm);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('pointerup', arm);
    };
  }, [productId, product, category, leaveProduct]);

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
      <Backdrop warm={!!product} low={settings.quality === 'low'} index={categoryIndex} count={categories.length} />
      <main
        className="stage"
        style={{ width: stage.width, height: stage.height, transform: Math.abs(stage.scale - 1) < 0.004 ? undefined : `scale(${stage.scale})` }}
      >
        <Gallery
          key={wide ? 'wide' : 'frame'}
          ref={gallery}
          spread={wide ? Math.min(1.3, (stage.width - 120) / 1920) : 1}
          initialIndex={categoryIndex}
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
        <p className="turn-hint">
          <RotateCw strokeWidth={1.6} />
          לתצוגה גדולה, סובבו את הטלפון
        </p>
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
