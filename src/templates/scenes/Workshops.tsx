import type { CSSProperties, ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useCycle } from './useCycle';
import type { SceneProps } from './index';

interface Topic {
  art: keyof typeof art;
  title: string;
}

const i = (n: number) => ({ '--i': n }) as CSSProperties;

/** Someone with both arms up. */
const person = (x: number, y: number, s: number, n: number, cls = 'l') => (
  <g key={n} transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="sc-hop" style={i(n)}>
      <circle className={cls} cy="-62" r="15" />
      <path className={cls} d="M0-42V8M0 8l-18 44M0 8l18 44" />
      <path className={`${cls} sc-wave`} d="M0-30C-14-34-26-52-30-76" />
      <path className={`${cls} sc-wave sc-wave--back`} d="M0-30C14-34 26-52 30-76" />
    </g>
  </g>
);

/** 400x300 drawings, one for each kind of workshop. */
const art = {
  smoke: (
    <>
      <path className="g sc-smoke" d="M250 150c-22-22 20-38 0-62s18-36 4-56" />
      <path className="g sc-smoke" style={i(2)} d="M278 154c-18-20 18-32 2-54s16-32 6-50" />
      <g className="sc-snap">
        <path className="l" d="M62 176h108l-10 14 12 14H62a6 6 0 0 1-6-6v-16a6 6 0 0 1 6-6ZM98 176v28" />
      </g>
      <g className="sc-snap sc-snap--back">
        <path className="l" d="M196 176h92v28h-90l12-14ZM262 176v28" />
        <circle className="p sc-pulse" cx="284" cy="190" r="9" />
      </g>
      <path className="g" d="M338 262c0-40 0-56-2-82M336 214c-26 0-34-16-34-32 22 0 34 12 34 32ZM338 236c24-2 32-18 32-32-22 0-32 14-32 32Z" />
      <path className="l" d="M40 262h330" opacity=".4" />
    </>
  ),
  plate: (
    <>
      <circle className="l" cx="200" cy="152" r="112" />
      <circle className="l" cx="200" cy="152" r="82" opacity=".5" />
      <g className="sc-turn">
        <path className="gf" d="M200 152V84a68 68 0 0 1 59 102Z" />
        <path className="yf" d="M200 152l59 34a68 68 0 0 1-118 0Z" />
        <path className="pf" d="M200 152l-59 34a68 68 0 0 1 59-102Z" />
        <circle className="l" cx="230" cy="124" r="10" />
        <path className="l" d="M182 196q18 14 36 0M166 128l12 16M180 118l8 14" />
      </g>
      <path className="l sc-nod" d="M46 60v56a16 16 0 0 0 32 0V60M62 60v184" />
      <path className="l sc-nod" style={i(3)} d="M338 60c-20 18-22 60-14 84h14ZM338 144v100" />
    </>
  ),
  sugar: (
    <>
      <path className="p" d="M68 226a132 132 0 0 1 60-111" />
      <path className="g" d="M134 111a132 132 0 0 1 132 0" />
      <path className="y" d="M272 115a132 132 0 0 1 60 111" />
      <g className="sc-needle">
        <path className="l" d="M200 226V128" />
      </g>
      <circle className="lf" cx="200" cy="226" r="13" />
      <path className="pf sc-pulse" d="M200 14c20 26 28 38 28 50a28 28 0 0 1-56 0c0-12 8-24 28-50Z" />
      <path className="l" d="M108 266h184" opacity=".45" />
    </>
  ),
  senior: (
    <>
      <path className="l" d="M50 266h300" opacity=".4" />
      {person(104, 206, 1, 0)}
      {person(200, 194, 1.18, 1, 'g')}
      {person(296, 206, 1, 2)}
      <path className="pf sc-pulse" transform="translate(200 38) scale(2.1)" d="M0 9C-13 0-11-10-5-10-2-10 0-7 0-5 0-7 2-10 5-10 11-10 13 0 0 9Z" />
    </>
  ),
} satisfies Record<string, ReactNode>;

/** An online workshop: the topic on the big screen, the other rooms around it, and the group watching. */
export function Workshops({ config }: SceneProps) {
  const topics = config.topics as Topic[];
  const [at, pick] = useCycle(topics.length, 4.2);
  const topic = topics[at];
  return (
    <div className="sc sc-workshops">
      <svg className="sc-lines" viewBox="0 0 1920 1080" aria-hidden="true">
        <path d="M742 420C790 420 780 520 812 530" className={at === 0 ? 'is-on' : ''} />
        <path d="M742 700C790 700 780 600 812 590" className={at === 1 ? 'is-on' : ''} />
        <path d="M1478 420C1430 420 1440 520 1408 530" className={at === 2 ? 'is-on' : ''} />
        <path d="M1478 700C1430 700 1440 600 1408 590" className={at === 3 ? 'is-on' : ''} />
      </svg>
      {topics.map((t, n) => (
        <button key={t.title} className={`sc-room sc-room--${n}${n === at ? ' is-on' : ''}`} onClick={() => pick(n)} aria-pressed={n === at}>
          <svg viewBox="0 0 400 300">{art[t.art]}</svg>
          <b>{t.title}</b>
        </button>
      ))}
      <div className="sc-call">
        <span className="sc-live">
          <i />
          מפגש מקוון
        </span>
        <div className="sc-call-art" key={topic.title}>
          <svg viewBox="0 0 400 300">{art[topic.art]}</svg>
          <b>{topic.title}</b>
        </div>
      </div>
      <div className="sc-group" aria-hidden="true">
        {Array.from({ length: 7 }, (_, n) => (
          <svg key={n} viewBox="0 0 100 100" style={i(n)}>
            <circle cx="50" cy="50" r="47" />
            <g className="sc-hop" style={i(n * 1.7)}>
              <circle className="lf" cx="50" cy="40" r="14" />
              <path className="lf" d="M24 84c2-34 50-34 52 0Z" />
            </g>
          </svg>
        ))}
      </div>
      <p className="sc-note">
        <ShieldCheck size={34} />
        {String(config.note ?? '')}
      </p>
    </div>
  );
}
