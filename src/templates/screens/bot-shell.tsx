import type { ReactNode, Ref } from 'react';
import { ChevronRight, Menu, ThumbsDown, ThumbsUp, X } from 'lucide-react';

/**
 * The bot as it looks in the Clalit app, redrawn from the product's own screens: the sheet, the field at the
 * bottom and their icons. Sizes are those of the original, 375 wide, and the stylesheet scales them to the phone.
 */

export interface Person {
  id: string;
  name: string;
  shirt: string;
  hair: string;
  long: boolean;
}

/** Invented people, drawn instead of the photographs in the original screens. */
export const PEOPLE: Person[] = [
  { id: 'dana', name: 'דנה', shirt: '#6bb8e8', hair: '#7d4a2d', long: true },
  { id: 'uri', name: 'אורי', shirt: '#f0c95c', hair: '#2e3d5c', long: false },
  { id: 'maya', name: 'מאיה', shirt: '#f291cf', hair: '#4b2f25', long: true },
  { id: 'noam', name: 'נועם', shirt: '#62cfa8', hair: '#a8652f', long: false },
  { id: 'gal', name: 'גל', shirt: '#9b8cf0', hair: '#59351f', long: false },
];

export const Face = ({ person }: { person: Person }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="32" fill="#dcecef" />
    {person.long && <path d="M18 28C16 8 48 8 46 28L48 46H16Z" fill={person.hair} />}
    <path d="M12 64C12 45 52 45 52 64Z" fill={person.shirt} />
    <rect x="27" y="36" width="10" height="12" rx="5" fill="#f2b894" />
    <circle cx="32" cy="28" r="12" fill="#fbd2b6" />
    <path d="M19 28C17 9 47 9 45 28 41 20 36 19 31 20 26 20 21 22 19 28Z" fill={person.hair} />
    <path d="M27 32q5 5 10 0" fill="none" stroke="#a3573b" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const STAR = 'M0-6.6C.7-1.9 1.9-.7 6.6 0 1.9.7.7 1.9 0 6.6-.7 1.9-1.9.7-6.6 0-1.9-.7-.7-1.9 0-6.6Z';

export const BotLogo = () => (
  <svg className="cb-logo" viewBox="0 0 70 70" aria-hidden="true">
    <circle cx="35" cy="35" r="35" fill="#96d600" />
    <circle cx="35" cy="35" r="21.7" fill="#fff" />
    <path d="M49.5 49.5l4.6 4.6" stroke="#fff" strokeWidth="9.6" strokeLinecap="round" />
    <text x="34.4" y="42" textAnchor="middle" fill="#17a1ba" fontWeight="800" fontSize="20.5">
      AI
    </text>
    <path d={STAR} transform="translate(43.2 16.8)" fill="#17a1ba" stroke="#fff" strokeWidth="2.4" paintOrder="stroke" strokeLinejoin="round" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 33 33" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round">
    <path d="M20.2 8.6A8 8 0 1 0 22.9 17.8M20.6 21.4l3.5 3.6" />
    <path d={STAR} transform="translate(21.4 11.6) scale(.6)" fill="#fff" stroke="none" />
  </svg>
);

const MicIcon = () => (
  <svg viewBox="0 0 20 26" aria-hidden="true" fill="none" stroke="#17a1ba" strokeWidth="1.5" strokeLinecap="round">
    <rect x="5.4" y="1.2" width="9.2" height="16.2" rx="4.6" />
    <path d="M2 13.4C2 23.6 18 23.6 18 13.4M10 21.2v3.2M7.8 24.6h4.4" />
  </svg>
);

const Globe = () => (
  <svg viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="#007dba" strokeWidth="1.1">
    <circle cx="7" cy="7" r="5.9" />
    <ellipse cx="7" cy="7" rx="2.7" ry="5.9" />
    <path d="M1.2 5.1h11.6M1.2 8.9h11.6" />
  </svg>
);

export const People = ({ value, onPick }: { value: Person; onPick: (p: Person) => void }) => (
  <div className="cb-people">
    {PEOPLE.map((p) => (
      <button key={p.id} className={p === value ? 'is-on' : ''} aria-pressed={p === value} onClick={() => onPick(p)}>
        <Face person={p} />
        {p.name}
      </button>
    ))}
  </div>
);

export const Notice = () => (
  <>
    <p>
      <b>לתשומת ליבך:</b> אני לא מיועד למענה בנושאים אישיים ורפואיים ולכן חשוב לא לכתוב לי פרטים מזהים (כמו תעודת זהות).
    </p>
    <p className="cb-link">אלו הם תנאי השימוש שלי.</p>
  </>
);

export const Dots = () => (
  <div className="cb-dots" aria-label="מחפש תשובה">
    <i />
    <i />
    <i />
  </div>
);

export const Thumbs = ({ value, onPick }: { value: number; onPick: (i: number) => void }) => (
  <div className="cb-thumbs">
    {[ThumbsUp, ThumbsDown].map((Icon, i) => (
      <button key={i} className={value === i ? 'is-on' : ''} aria-label={i ? 'התשובה לא עזרה' : 'התשובה עזרה'} onClick={() => onPick(i)}>
        <Icon size={17} strokeWidth={1.5} />
      </button>
    ))}
  </div>
);

interface ShellProps {
  owner: Person;
  children: ReactNode;
  list?: Ref<HTMLDivElement>;
  /** What the field holds. */
  text: ReactNode;
  /** For words in another direction than the screen around them. */
  textDir?: 'rtl' | 'ltr';
  recording?: boolean;
  clock?: string;
  overlay?: ReactNode;
  onClose: () => void;
  /** Without it the field has no microphone, as in the typed bot. */
  onMic?: () => void;
  /** The visitor tapped the empty field. */
  onField?: () => void;
  onSend: () => void;
  /** Languages written from the left turn the conversation and the field around. */
  dir?: 'rtl' | 'ltr';
  /** With it the language under the field is a link that opens a menu. */
  language?: { name: string; terms: string; open: boolean; onOpen: () => void };
}

export function BotShell({ owner, children, list, text, textDir, recording = false, clock, overlay, onClose, onMic, onField, onSend, dir, language }: ShellProps) {
  return (
    <div className="cb">
      <div className="cb-behind" aria-hidden="true">
        <i>
          <ChevronRight size={17} strokeWidth={1.6} />
        </i>
        <span>
          <Face person={owner} />
          {owner.name}
        </span>
        <i>
          <Menu size={17} strokeWidth={1.6} />
        </i>
      </div>
      <div className="cb-sheet">
        <button className="cb-x" onClick={onClose} aria-label="סגירה והתחלה מחדש">
          <X size={16} strokeWidth={2.2} />
        </button>
        <BotLogo />
        <div className="cb-list" ref={list} dir={dir}>
          {children}
        </div>
        {recording && (
          <time className="cb-clock" dir="ltr">
            {clock}
          </time>
        )}
        <div className={`cb-foot${language?.open ? ' is-under' : ''}`} dir={dir}>
          <div className="cb-field">
            <p className={recording ? 'is-live' : ''} dir={textDir} onClick={onField}>
              <span>{text}</span>
            </p>
            {onMic && (
              <button className={recording ? 'cb-stop' : 'cb-mic'} onClick={onMic} aria-label={recording ? 'סיום ההקלטה' : 'הקלטה'}>
                {recording ? <i /> : <MicIcon />}
              </button>
            )}
            <button className="cb-send" onClick={onSend} disabled={recording} aria-label="שליחה">
              <SearchIcon />
            </button>
          </div>
          <p className="cb-terms">
            {language ? (
              <>
                <button className="cb-lang" onClick={language.onOpen} aria-label="בחירת שפה">
                  <Globe /> {language.name}
                </button>{' '}
                | {language.terms}
              </>
            ) : (
              <>
                <Globe /> עברית | תנאי שימוש
              </>
            )}
          </p>
        </div>
        {overlay}
      </div>
    </div>
  );
}
