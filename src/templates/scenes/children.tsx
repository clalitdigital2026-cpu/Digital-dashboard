import type { ReactNode } from 'react';

const SKIN = '#ffd3b0';
const SHADE = '#f2ae86';
const HAIR = '#8a4f2d';
const MINT = '#5cf0b6';
const MINT_DARK = '#27bd88';
const INK = '#3a2233';
const PINK = '#ff5fcf';
const BLUE = '#4f93ff';

/** A round-ended arm or leg. */
const Limb = ({ d, w = 13, color = SKIN }: { d: string; w?: number; color?: string }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

/** The same child at every age: round cheeks, big low eyes and one curl. The hair fills in with the years. */
function Head({ y, r, hair = 0, asleep = false }: { y: number; r: number; hair?: 0 | 1 | 2; asleep?: boolean }) {
  return (
    <g transform={`translate(0 ${y}) scale(${r / 30})`}>
      <circle cx="-29" cy="4" r="6.5" fill={SHADE} />
      <circle cx="29" cy="4" r="6.5" fill={SHADE} />
      <ellipse rx="30.5" ry="29" fill={SKIN} />
      {hair === 1 && <path d="M-25-16C-20-34 20-34 25-16 14-23 6-24 0-20-6-24-14-23-25-16Z" fill={HAIR} />}
      {hair === 2 && <path d="M-31 2C-36-42 36-42 31 2 28-6 24-13 17-16 4-9-14-10-20-17-26-12-29-6-31 2Z" fill={HAIR} />}
      <path d="M-2-27c-5-10 9-15 11-7 1 5-6 6-6 2" fill="none" stroke={HAIR} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="-18" cy="12" rx="6" ry="4.5" fill="#ff8fa6" opacity=".75" />
      <ellipse cx="18" cy="12" rx="6" ry="4.5" fill="#ff8fa6" opacity=".75" />
      {asleep ? (
        <path d="M-16 4q5 5 10 0M6 4q5 5 10 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      ) : (
        <>
          <ellipse cx="-11" cy="3" rx="3.8" ry="4.8" fill={INK} />
          <ellipse cx="11" cy="3" rx="3.8" ry="4.8" fill={INK} />
          <circle cx="-9.5" cy="1" r="1.5" fill="#fff" />
          <circle cx="12.5" cy="1" r="1.5" fill="#fff" />
        </>
      )}
      <path d={asleep ? 'M-4 14q4 3 8 0' : 'M-8 13q8 9 16 0'} fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </g>
  );
}

/** Feet at 0,0. */
export const newborn: ReactNode = (
  <g transform="rotate(-9)">
    <path d="M-40-78C-41-106-22-121 0-121S41-106 40-78C46-52 26-14 14-4Q0 4-14-4C-26-14-46-52-40-78Z" fill={MINT} />
    <Head y={-80} r={30} asleep />
    <path d="M-42-60C-22-42 20-40 42-60 43-40 25-13 14-4Q0 4-14-4C-25-13-43-40-42-60Z" fill={MINT} />
    <path d="M-42-60C-26-46 2-32 24-14 20-9 17-6 14-4Q0 4-14-4C-25-13-43-40-42-60Z" fill="#a5fbd9" />
    <path d="M42-60C28-44 12-37-3-33" fill="none" stroke={MINT_DARK} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-14-24c-4-5-11 0-6 5l6 5 6-5c5-5-2-10-6-5Z" fill={PINK} />
  </g>
);

export const halfYear: ReactNode = (
  <>
    <Limb d="M-21-58Q-42-54-46-42" color={MINT} w={15} />
    <circle cx="-47" cy="-36" r="7.5" fill={SKIN} />
    <path d="M-18-70C-34-60-38-24-28-6Q0-1 28-6C38-24 34-60 18-70Z" fill={MINT} />
    <Limb d="M-18-13Q-34-20-46-10" color={MINT} w={20} />
    <Limb d="M18-13Q34-20 46-10" color={MINT} w={20} />
    <ellipse cx="-56" cy="-13" rx="9" ry="12" fill={SKIN} />
    <ellipse cx="56" cy="-13" rx="9" ry="12" fill={SKIN} />
    <circle cx="-56" cy="-11" r="3.5" fill={SHADE} />
    <circle cx="56" cy="-11" r="3.5" fill={SHADE} />
    <g className="sc-wave" style={{ transformBox: 'view-box', transformOrigin: '24px -58px' }}>
      <path d="M50-86l9-15" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="63" cy="-109" r="10" fill={PINK} />
      <Limb d="M23-58Q40-60 46-76" color={MINT} w={15} />
      <circle cx="48" cy="-82" r="7.5" fill={SKIN} />
    </g>
    <path d="M-18-68C-20-40 20-40 18-68Z" fill="#fff" />
    <path d="M0-50c-3-4-9 0-5 4l5 4 5-4c4-4-2-8-5-4Z" fill={PINK} />
    <Head y={-98} r={33} />
  </>
);

export const oneYear: ReactNode = (
  <>
    <Limb d="M-14-40L-15-14M14-40L15-14" w={19} />
    <Limb d="M-13-50L-14-34M13-50L14-34" color={BLUE} w={25} />
    <Limb d="M-24-7h9M15-7h9" color="#fff" w={14} />
    <Limb d="M-20-104Q-38-100-50-110" color={MINT} w={15} />
    <circle cx="-54" cy="-113" r="7.5" fill={SKIN} />
    <g className="sc-wave" style={{ transformBox: 'view-box', transformOrigin: '20px -104px' }}>
      <Limb d="M20-104Q38-104 48-120" color={MINT} w={15} />
      <circle cx="51" cy="-125" r="7.5" fill={SKIN} />
    </g>
    <path d="M-16-116C-30-110-33-76-29-54Q0-44 29-54C33-76 30-110 16-116Z" fill={MINT} />
    <path d="M0-88c-4-5-12 0-6 6l6 5 6-5c6-6-2-11-6-6Z" fill={PINK} />
    <Head y={-147} r={33} hair={1} />
  </>
);

export const threeYears: ReactNode = (
  <>
    <Limb d="M-12-60V-12" w={16} />
    <Limb d="M12-60V-12" w={16} />
    <Limb d="M-20-7h8M12-7h8" color="#fff" w={14} />
    <Limb d="M-20-146Q-36-134-40-112" color={MINT} w={15} />
    <circle cx="-41" cy="-104" r="7.5" fill={SKIN} />
    <g className="sc-sway">
      <path d="M54-168C50-192 62-208 58-232" fill="none" stroke="#fff" strokeWidth="2.5" />
      <ellipse cx="58" cy="-262" rx="26" ry="30" fill={PINK} />
      <path d="M58-232l-5 8h10Z" fill={PINK} />
      <ellipse cx="49" cy="-273" rx="5" ry="9" fill="#fff" opacity=".6" transform="rotate(20 49 -273)" />
    </g>
    <Limb d="M20-146Q38-144 50-158" color={MINT} w={15} />
    <circle cx="54" cy="-163" r="7.5" fill={SKIN} />
    <path d="M-14-160C-28-156-28-124-26-84H26C28-124 28-156 14-160Z" fill={MINT} />
    <path d="M-26-100H26L25-50H3L0-68-3-50H-25Z" fill={BLUE} />
    <path d="M-14-98L-13-158M14-98L13-158" stroke={BLUE} strokeWidth="7" />
    <Head y={-190} r={33} hair={2} />
  </>
);

export const sixYears: ReactNode = (
  <>
    <rect x="-37" y="-208" width="74" height="78" rx="20" fill={PINK} />
    <Limb d="M-12-96V-12" color={BLUE} w={20} />
    <Limb d="M12-96V-12" color={BLUE} w={20} />
    <Limb d="M-22-7h9M13-7h9" color="#fff" w={14} />
    <Limb d="M-23-194Q-40-172-40-144" color={MINT} w={15} />
    <circle cx="-40" cy="-134" r="7.5" fill={SKIN} />
    <g className="sc-wave" style={{ transformBox: 'view-box', transformOrigin: '23px -194px' }}>
      <Limb d="M23-194Q46-194 56-222" color={MINT} w={15} />
      <circle cx="59" cy="-230" r="7.5" fill={SKIN} />
    </g>
    <path d="M-14-212C-30-208-28-150-26-104Q0-98 26-104C28-150 30-208 14-212Z" fill={MINT} />
    <path d="M-16-207V-156M16-207V-156" stroke={PINK} strokeWidth="7" strokeLinecap="round" />
    <Head y={-242} r={34} hair={2} />
  </>
);
