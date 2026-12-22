import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Metric } from '../data/types';
import { prefersReducedMotion } from '../hooks/useMotion';
import type { TemplateProps } from './index';

type Variant = 'figures' | 'ring' | 'bars' | 'compare' | 'trend';

/** Counts up once when it appears. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const digits = Number.isInteger(value) ? 0 : Number.isInteger(Math.round(value * 1000) / 100) ? 1 : 2;
  useLayoutEffect(() => {
    const o = { v: 0 };
    const show = () => {
      if (ref.current) ref.current.textContent = o.v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    };
    show();
    const t = gsap.to(o, { v: value, duration: prefersReducedMotion() ? 0.01 : 1.5, ease: 'power3.out', delay: 0.25, onUpdate: show });
    return () => void t.kill();
  }, [value, digits]);
  return <span ref={ref}>0</span>;
}

const Value = ({ m }: { m: Metric }) => (
  <>
    {m.prefix}
    <CountUp value={m.value} />
    <small>{m.suffix}</small>
  </>
);
const share = (m: Metric, v = m.value) => Math.max(0, Math.min(1, v / (m.max ?? 100)));

/** Bars and lines grow from zero after the first paint. */
function useGrown(): boolean {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setGrown(true), 180);
    return () => window.clearTimeout(t);
  }, []);
  return grown;
}

function Side({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="data-side">
      {metrics.map((m) => (
        <div key={m.label}>
          <b>
            <Value m={m} />
          </b>
          {m.label}
        </div>
      ))}
    </div>
  );
}

/** Plain large numbers, for facts that have no scale to be drawn against. */
function Figures({ metrics }: { metrics: Metric[] }) {
  return (
    <ul className="data-figures">
      {metrics.slice(0, 3).map((m) => (
        <li key={m.label}>
          <b>
            <Value m={m} />
          </b>
          {m.label}
        </li>
      ))}
    </ul>
  );
}

function Ring({ metrics }: { metrics: Metric[] }) {
  const grown = useGrown();
  const [hero, ...others] = metrics;
  const id = useId();
  return (
    <>
      <div className="data-ring">
        <svg viewBox="0 0 400 400" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff9ae5" />
              <stop offset="1" stopColor="#ff28b8" />
            </linearGradient>
          </defs>
          <circle className="track" cx="200" cy="200" r="172" />
          <circle className="glow" cx="200" cy="200" r="172" pathLength={1} strokeDasharray={`${grown ? share(hero) : 0} 1`} />
          <circle className="fill" cx="200" cy="200" r="172" stroke={`url(#${id})`} pathLength={1} strokeDasharray={`${grown ? share(hero) : 0} 1`} />
          <circle className="ticks" cx="200" cy="200" r="140" pathLength={120} strokeDasharray="0.4 1.6" />
        </svg>
        <p>
          <b>
            <Value m={hero} />
          </b>
          {hero.label}
        </p>
      </div>
      <Side metrics={others.slice(0, 2)} />
    </>
  );
}

function Bars({ metrics }: { metrics: Metric[] }) {
  const grown = useGrown();
  const top = Math.max(...metrics.map((m) => m.value));
  return (
    <ul className="data-bars">
      {metrics.map((m, i) => (
        <li key={m.label} className={m.value === top ? 'is-top' : ''}>
          <span>{m.label}</span>
          <i>
            <em style={{ width: grown ? `${share(m) * 100}%` : 0, transitionDelay: `${i * 110}ms` }} />
          </i>
          <b>
            <Value m={m} />
          </b>
        </li>
      ))}
    </ul>
  );
}

function Compare({ metrics }: { metrics: Metric[] }) {
  const [after, setAfter] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setAfter(true), 1500);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="data-compare">
      <div className="toggle" role="group">
        <button className={after ? '' : 'is-on'} onClick={() => setAfter(false)}>
          לפני
        </button>
        <button className={after ? 'is-on' : ''} onClick={() => setAfter(true)}>
          אחרי
        </button>
      </div>
      {metrics.map((m) => (
        <div key={m.label} className="pair">
          <p>
            {m.label}
            <b>
              {after ? m.value : m.before}
              <small>{m.suffix}</small>
            </b>
          </p>
          <span className="pair-bar">
            <i className="was" style={{ width: `${share(m, m.before) * 100}%` }} />
            <i className={`now${after ? ' is-after' : ''}`} style={{ width: `${Math.max(0.012, share(m, after ? m.value : m.before)) * 100}%` }} />
          </span>
          <small className="pair-note">
            לפני: {m.before}
            {m.suffix}
          </small>
        </div>
      ))}
    </div>
  );
}

function Trend({ metrics }: { metrics: Metric[] }) {
  const [hero, ...others] = metrics;
  const series = hero.series ?? [hero.value];
  const [hover, setHover] = useState(series.length - 1);
  const id = useId();
  const w = 640;
  const h = 300;
  const lo = Math.min(...series);
  const hi = Math.max(...series);
  const pad = (hi - lo) * 0.18 || 1;
  // Time runs left to right, as in every Hebrew chart, so a rise also looks like a rise.
  const x = (i: number) => 24 + (i / Math.max(1, series.length - 1)) * (w - 48);
  const y = (v: number) => h - 14 - ((v - lo + pad) / (hi - lo + pad * 2)) * (h - 40);
  const line = series.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const step = (w - 48) / Math.max(1, series.length - 1);
  return (
    <>
      <div className="data-hero">
        <b>
          <Value m={hero} />
        </b>
        {hero.label}
      </div>
      <svg className="data-trend" viewBox={`0 0 ${w} ${h + 44}`} role="img" aria-label={`${hero.label}: ${series.join(', ')}`}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff28b8" stopOpacity=".45" />
            <stop offset="1" stopColor="#ff28b8" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <line key={k} className="grid" x1="0" x2={w} y1={k * (h - 14)} y2={k * (h - 14)} />
        ))}
        <path className="area" d={`${line}L${x(series.length - 1)} ${h - 14}L${x(0)} ${h - 14}Z`} fill={`url(#${id})`} />
        <path className="line-glow" d={line} pathLength={1} />
        <path className="line" d={line} pathLength={1} />
        <line className="cross" x1={x(hover)} x2={x(hover)} y1="0" y2={h - 14} />
        <circle className="point" cx={x(hover)} cy={y(series[hover])} r="10" />
        <text className="point-value" x={Math.min(w - 40, Math.max(40, x(hover)))} y={Math.max(24, y(series[hover]) - 26)}>
          {series[hover]}
        </text>
        <text className="axis" x={x(0) - 24} y={h + 28} textAnchor="end">
          התחלה
        </text>
        <text className="axis" x={x(series.length - 1) + 24} y={h + 28} textAnchor="start">
          היום
        </text>
        {series.map((_, i) => (
          <rect key={i} x={x(i) - step / 2} y="0" width={step} height={h} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
        ))}
      </svg>
      <Side metrics={others.slice(0, 2)} />
    </>
  );
}

const variants = { figures: Figures, ring: Ring, bars: Bars, compare: Compare, trend: Trend };

/** Template D. Any metric that is not final carries the sample-data badge. */
export function DataView({ product, config }: TemplateProps) {
  const variant = (config.variant as Variant) ?? 'ring';
  const View = variants[variant] ?? Ring;
  if (!product.metrics.length) return null;
  return (
    <div className={`data data--${variant}`}>
      <div className="data-light" />
      <View metrics={product.metrics} />
      {typeof config.note === 'string' && <p className="data-note">{config.note}</p>}
      {product.metrics.some((m) => m.isPlaceholder) && <span className="sample-badge">נתוני דמה</span>}
    </div>
  );
}
