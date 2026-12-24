import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { productsOf } from '../data';
import type { Category, Product, Settings } from '../data/types';
import { useDemo } from '../hooks/demo';
import { lite } from '../hooks/device';
import { LineIcon } from '../icons/line';
import { ProductIcon } from '../icons/products';
import { preloadTemplates, templates, wideByDefault } from '../templates';
import { Logo } from './Brand';
import { DemoButtons, DemoLight } from './Demo';
import { Rail } from './Rail';
import { Safe } from './Safe';
import { ShotButtons } from './ShotButtons';

interface Props {
  product: Product;
  category: Category;
  quality: Settings['quality'];
  onBack: () => void;
  onMove: (direction: 1 | -1) => void;
  onGo: (id: string) => void;
}

const titleSize = (title: string): number => {
  const n = title.length;
  if (n <= 9) return 118;
  if (n <= 12) return 104;
  if (n <= 16) return 88;
  return 74;
};

export function ProductPage({ product, category, quality, onBack, onMove, onGo }: Props) {
  // `target` is the station that was pressed, `shown` the one on screen. They differ during a change.
  const [current, setCurrent] = useState({ product, target: 0, shown: 0 });
  if (current.product !== product) setCurrent({ product, target: 0, shown: 0 });
  const { target, shown } = current.product === product ? current : { target: 0, shown: 0 };

  const copy = useRef<HTMLDivElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const section = product.sections[shown];
  const view = section.view ?? product.template;
  const layout = section.layout ?? (wideByDefault.has(view) ? 'wide' : 'split');
  const config = { ...(section.view && section.view !== product.template ? {} : product.sceneConfig), ...section.config };
  const Template = templates[view];
  // The same visual stays mounted between stations, so a phone or a city never blinks.
  const visualKey = `${product.id}:${view}:${String(config.screen ?? config.scene ?? config.variant ?? '')}`;
  const nextSection = product.sections[target];
  const nextView = nextSection.view ?? product.template;
  const nextConfig = { ...(nextSection.view && nextSection.view !== product.template ? {} : product.sceneConfig), ...nextSection.config };
  const nextKey = `${product.id}:${nextView}:${String(nextConfig.screen ?? nextConfig.scene ?? nextConfig.variant ?? '')}`;

  const demo = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);
  /* Long titles shrink to one line instead of running into the picture. */
  useLayoutEffect(() => {
    const el = heading.current!;
    const fit = () => {
      el.style.fontSize = '';
      const base = layout === 'split' ? titleSize(product.title) : 88;
      el.style.fontSize = `${base}px`;
      const room = el.clientWidth;
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = el.getBoundingClientRect();
      const width = (range.getBoundingClientRect().width * room) / (box.width || 1);
      if (width > room) el.style.fontSize = `${Math.floor((base * room) / width)}px`;
    };
    fit();
    void document.fonts.ready.then(fit);
  }, [product, layout]);

  useEffect(() => {
    if (!lite) preloadTemplates();
  }, []);

  useEffect(() => {
    if (target === shown) return;
    const tl = gsap.timeline({
      onComplete: () => setCurrent((c) => (c.product === product ? { ...c, shown: c.target } : c)),
    });
    tl.to(copy.current, { opacity: 0, x: 26, duration: 0.24, ease: 'power2.in' }, 0.12);
    if (nextKey !== visualKey) tl.to(visual.current, { opacity: 0, scale: 0.96, duration: 0.26, ease: 'power2.in' }, 0.12);
    return () => void tl.kill();
  }, [target, shown, product, nextKey, visualKey]);

  useLayoutEffect(() => {
    const parts = copy.current!.querySelectorAll('[data-in]');
    const tl = gsap
      .timeline()
      .set(copy.current, { opacity: 1, x: 0 })
      .fromTo(parts, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06, clearProps: 'transform' }, 0.05);
    return () => void tl.kill();
  }, [product, shown]);

  useLayoutEffect(() => {
    const t = gsap.fromTo(
      visual.current,
      { opacity: 0, scale: 0.94 },
      { opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out', clearProps: 'transform' },
    );
    return () => void t.kill();
  }, [visualKey]);

  const list = productsOf(category.id);
  const position = list.indexOf(product);
  const subtitle = section.subtitle ?? product.subtitle;
  const text = section.text ?? (section.subtitle || layout === 'wide' ? '' : product.description);
  const shots = (config.screen === 'shots' && (config.shots as { src: string; icon?: string; button?: string }[])) || [];
  const highlights = section.highlights ?? (shown === 0 ? product.highlights : []);

  return (
    <article
      className={`product is-${layout}${section.demo ? ' has-demo' : ''}${demo === 'fly' || demo === 'run' ? ' is-demo' : ''}`}
      aria-label={product.title}
    >
      <div className="frame">
        <Rail
          key={product.id}
          sections={product.sections}
          active={target}
          shape={view === 'phone' ? 'loop' : 'arc'}
          onSelect={(i) => setCurrent((c) => ({ ...c, target: i }))}
        />

        <div className="visual" ref={visual} key={visualKey}>
          <Safe
            fallback={
              <div className="visual-fallback">
                <ProductIcon name={product.icon} />
              </div>
            }
          >
            <Suspense fallback={null}>
              <Template
                product={product}
                section={section}
                config={config}
                layout={layout}
                quality={quality}
                onStation={(id) => {
                  const i = product.sections.findIndex((s) => s.id === id);
                  if (i >= 0) setCurrent((c) => ({ ...c, target: i }));
                }}
              />
            </Suspense>
          </Safe>
        </div>

        <div className={`copy copy--${layout}`} ref={copy}>
          <p className="copy-category" data-in>
            <ProductIcon name={product.icon} />
            {category.title}
            {product.isPlaceholder && <small>תוכן דמה</small>}
          </p>
          <h1 data-in ref={heading}>
            {product.title}
          </h1>
          <h2 data-in>{subtitle}</h2>
          {text && (
            <p className="copy-text" data-in>
              {text}
            </p>
          )}
          {layout === 'split' && highlights.length > 0 && (
            <ul className="highlights" data-in>
              {highlights.map((h) => (
                <li key={h.label}>
                  <LineIcon name={h.icon} size={68} stroke={1.4} />
                  {h.label}
                </li>
              ))}
            </ul>
          )}
          {section.call && (
            <p className="copy-call" data-in>
              <LineIcon name="click" size={46} stroke={2} />
              {section.call}
              <ArrowLeft size={44} strokeWidth={2.4} />
            </p>
          )}
          {shots.length > 1 && shots.every((s) => s.button) && <ShotButtons shots={shots} />}
          {section.demo && <DemoButtons demo={section.demo} />}
          {section.note && (
            <p className="copy-note" data-in>
              {section.note}
            </p>
          )}
        </div>
        {section.demo && <DemoLight />}
      </div>

      <Logo small />
      <button className="page-link page-back" onClick={onBack}>
        <ArrowRight size={34} />
        חזרה לגלריה
      </button>
      <footer className="page-footer">
        <button className="page-link" onClick={() => onMove(-1)}>
          <ArrowRight size={34} />
          המוצר הקודם
        </button>
        <div className="page-dots">
          {list.map((p, i) => (
            <button key={p.id} className={i === position ? 'is-on' : ''} aria-label={p.title} onClick={() => onGo(p.id)} />
          ))}
          <span dir="ltr">
            <b>{String(position + 1).padStart(2, '0')}</b> / {String(list.length).padStart(2, '0')}
          </span>
        </div>
        <button className="page-link" onClick={() => onMove(1)}>
          המוצר הבא
          <ArrowLeft size={34} />
        </button>
      </footer>
    </article>
  );
}
