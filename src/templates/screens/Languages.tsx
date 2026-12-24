import { useEffect, useRef, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { setDemo, startDemo, takeAsked, useDemo, useDemoKind } from '../../hooks/demo';
import { prefersReducedMotion } from '../../hooks/useMotion';
import { BotShell, Dots, PEOPLE } from './bot-shell';
import { Look } from './Look';

interface Language {
  id: string;
  /** As written in the bot's own menu. */
  name: string;
  dir: 'rtl' | 'ltr';
  terms: string;
  say: string;
  answer: string;
}

/** The order of the bot's menu. Hebrew and English are the words of the original screens, the others translate them. */
const LANGUAGES: Language[] = [
  {
    id: 'en',
    name: 'English',
    dir: 'ltr',
    terms: 'Terms of Use',
    say: "I'm looking for a summary of a visit to an ophthalmologist I saw last year.",
    answer: 'I see that you visited an ophthalmologist both at the clinic and at the hospital. What conclusion are you looking for?',
  },
  {
    id: 'ru',
    name: 'Русский',
    dir: 'ltr',
    terms: 'Условия использования',
    say: 'Я ищу заключение офтальмолога, у которого был на приёме в прошлом году.',
    answer: 'Вижу, что вы были у офтальмолога и в поликлинике, и в больнице. Какое заключение вы ищете?',
  },
  {
    id: 'ar',
    name: 'عربي',
    dir: 'rtl',
    terms: 'شروط الاستخدام',
    say: 'أبحث عن ملخص زيارة لطبيب العيون الذي زرته في العام الماضي.',
    answer: 'أرى أنك زرت طبيب عيون في العيادة وفي المستشفى أيضًا. أي ملخص تبحث عنه؟',
  },
  {
    id: 'fr',
    name: 'Français',
    dir: 'ltr',
    terms: "Conditions d'utilisation",
    say: "Je cherche le compte rendu d'une visite chez un ophtalmologue que j'ai consulté l'année dernière.",
    answer: "Je vois que vous avez consulté un ophtalmologue à la clinique et à l'hôpital. Quel compte rendu cherchez-vous ?",
  },
  {
    id: 'he',
    name: 'עברית',
    dir: 'rtl',
    terms: 'תנאי שימוש',
    say: 'אני מחפש סיכום ביקור של רופא עיניים שהייתי אצלו בשנה שעברה.',
    answer: 'אני רואה שביקרת אצל רופא עיניים גם במרפאה וגם בבית חולים. איזה סיכום אתה מחפש?',
  },
];
const HEBREW = LANGUAGES[4];
const after = (l: Language) => LANGUAGES[(LANGUAGES.indexOf(l) + 1) % LANGUAGES.length];
/** The languages written into the Hebrew bot, one in each demonstration of the automatic recognition. */
const WRITTEN = ['ru', 'ar', 'fr', 'en'].map((id) => LANGUAGES.find((l) => l.id === id)!);

/** `rest` shows a conversation that already took place, `answer` one that has just ended. In `detect` the bot changes its own language. */
type Phase = 'rest' | 'menu' | 'type' | 'review' | 'think' | 'detect' | 'answer';

const AFTER_TOUCH = 14;
/** How long each phase lasts in a guided demonstration, in seconds. */
const WAIT = { rest: 1, menu: 2.2, review: 1.6, think: 1.6, detect: 2.6, answer: 5 };
/** With nobody around, the demonstration starts by itself. */
const ALONE = 12;

const LOOK: Partial<Record<Phase, { at: string; room: number; round?: number }>> = {
  rest: { at: '.cb-lang', room: 6 },
  menu: { at: '.cb-langs .is-next', room: 1 },
  type: { at: '.cb-field', room: 5 },
  review: { at: '.cb-send', room: 7 },
  think: { at: '.cb-say', room: 6, round: 22 },
  detect: { at: '.cb-lang', room: 6 },
  answer: { at: '.cb-told', room: 6, round: 24 },
};

/** The same question in the five languages of the Clalit bot, acted out: picked from its menu, or recognized from what was written. Nothing leaves the screen. */
export function Languages() {
  const demo = useDemo();
  const kind = useDemoKind();
  const guided = demo === 'run';
  const detects = kind === 'detect';
  // A language that was pressed on the overview opens the demonstration in that language.
  const [asked] = useState(() => {
    const id = takeAsked();
    return LANGUAGES.find((l) => l.id === id);
  });
  const [lang, setLang] = useState(asked === HEBREW ? LANGUAGES[0] : HEBREW);
  /** The language of the conversation. The bot around it may still be in another one. */
  const [said, setSaid] = useState(lang);
  const written = useRef(0);
  const [next, setNext] = useState(asked ?? LANGUAGES[0]);
  const [phase, setPhase] = useState<Phase>('rest');
  const [typed, setTyped] = useState(0);
  const [thanks, setThanks] = useState(0);
  const [touched, setTouched] = useState(false);
  /** What to return to when the menu closes without a choice. */
  const before = useRef<Phase>('rest');
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDemo('wait');
    const t = asked ? window.setTimeout(() => startDemo('choose'), 1300) : 0;
    return () => {
      window.clearTimeout(t);
      setDemo('off');
    };
  }, [asked]);

  const write = (l: Language, around = l) => {
    setLang(around);
    setSaid(l);
    setNext(after(l));
    setTyped(0);
    setThanks(-1);
    setPhase('type');
  };

  // The button outside the phone was pressed: the light needs the resting screen in its place.
  useEffect(() => {
    if (demo !== 'fly') return;
    setTouched(false);
    setPhase('rest');
    if (detects) {
      setLang(HEBREW);
      setSaid(HEBREW);
    } else setSaid(lang);
    // Only the button starts this, never a new language.
  }, [demo, detects]);

  // Each phase leads to the next. A visitor who touched the screen gets more time to look.
  useEffect(() => {
    if (phase === 'type' || (phase === 'rest' && demo === 'fly')) return;
    const own = !guided || (touched && phase === 'review');
    const wait = phase === 'think' || phase === 'detect' ? WAIT[phase] : !own ? WAIT[phase] : phase === 'rest' && !touched ? ALONE : AFTER_TOUCH;
    const t = window.setTimeout(() => {
      if (phase === 'rest') {
        if (!guided) startDemo(detects ? 'choose' : 'detect');
        else if (detects) write(WRITTEN[written.current++ % WRITTEN.length], HEBREW);
        else setPhase('menu');
      } else if (phase === 'menu') {
        if (guided) write(next);
        else setPhase(before.current);
      } else if (phase === 'review') setPhase('think');
      else if (phase === 'think' && said !== lang) {
        setLang(said);
        setPhase('detect');
      } else if (phase === 'think' || phase === 'detect') setPhase('answer');
      else if (guided) setDemo('done');
      else {
        setTouched(false);
        setPhase('rest');
        setDemo('wait');
      }
    }, wait * 1000);
    return () => window.clearTimeout(t);
  }, [phase, demo, guided, detects, touched, next, thanks, said, lang]);

  useEffect(() => {
    if (phase !== 'type') return;
    if (prefersReducedMotion()) setTyped(said.say.length);
    const done = typed >= said.say.length;
    const t = window.setTimeout(() => (done ? setPhase('review') : setTyped(typed + 1)), done ? 450 : typed ? 42 : 800);
    return () => window.clearTimeout(t);
  }, [phase, typed, said]);

  useEffect(() => {
    list.current?.scrollTo({ top: 0 });
  }, [phase]);

  /** From here the visitor leads. */
  const lead = () => {
    setTouched(true);
    setDemo('wait');
  };
  const compose = () => {
    if (phase !== 'rest' && phase !== 'answer') return;
    lead();
    write(lang);
  };

  const writing = phase === 'type' || phase === 'review';
  const look = !guided ? undefined : detects && phase === 'rest' ? LOOK.type : LOOK[phase];
  return (
    <>
      <BotShell
        owner={PEOPLE[0]}
        list={list}
        dir={lang.dir}
        text={writing ? said.say.slice(0, typed) : ''}
        textDir={writing ? said.dir : undefined}
        language={{
          name: lang.name,
          terms: lang.terms,
          open: phase === 'menu',
          onOpen: () => {
            if (phase === 'think' || phase === 'detect') return;
            lead();
            before.current = phase === 'answer' ? 'answer' : 'rest';
            setPhase('menu');
          },
        }}
        onClose={() => {
          lead();
          setLang(HEBREW);
          setSaid(HEBREW);
          setNext(LANGUAGES[0]);
          setThanks(0);
          setPhase('rest');
        }}
        onField={compose}
        onSend={() => {
          if (writing) {
            setTouched(true);
            setTyped(said.say.length);
            setPhase('think');
          } else compose();
        }}
        overlay={
          phase === 'menu' && (
            <>
              <button className="cb-away" onClick={() => setPhase(before.current)} aria-label="סגירת רשימת השפות" />
              <div className="cb-langs" role="group" aria-label="בחירת שפה">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    lang={l.id}
                    className={guided && l === next ? 'is-next' : ''}
                    disabled={l === lang}
                    onClick={() => {
                      lead();
                      write(l);
                    }}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </>
          )
        }
      >
        {!writing && (
          <div className="cb-talk" lang={said.id} dir={said.dir}>
            <p className="cb-say">{said.say}</p>
            {phase === 'think' || phase === 'detect' ? (
              <Dots />
            ) : (
              <div className="cb-told">
                <p>{said.answer}</p>
                <div>
                  {[ThumbsUp, ThumbsDown].map((Icon, i) => (
                    <button
                      key={i}
                      className={thanks === i ? 'is-on' : ''}
                      aria-label={i ? 'התשובה לא עזרה' : 'התשובה עזרה'}
                      onClick={() => {
                        setTouched(true);
                        setThanks(i);
                      }}
                    >
                      <Icon size={18} strokeWidth={1.4} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </BotShell>
      <Look at={look?.at ?? ''} room={look?.room} round={look?.round} />
    </>
  );
}
