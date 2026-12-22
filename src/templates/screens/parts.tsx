import type { ReactNode } from 'react';
import { ChevronRight, Menu } from 'lucide-react';
import clalitLogo from '../../assets/clalit-logo.png?inline';

export const AppBar = () => (
  <div className="app-bar">
    <img src={clalitLogo} width={422} height={119} alt="כללית" draggable={false} />
    <Menu size={30} strokeWidth={2.2} />
  </div>
);

export const Screen = ({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) => (
  <div className="app">
    <AppBar />
    <h3 className="app-title">
      {icon}
      {title}
    </h3>
    {children}
  </div>
);

export const Done = ({ title, text, onAgain }: { title: string; text: string; onAgain: () => void }) => (
  <div className="app-done">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="52" />
      <path pathLength={1} d="M36 62l17 17 33-37" />
    </svg>
    <b>{title}</b>
    <p>{text}</p>
    <button className="app-link" onClick={onAgain}>
      <ChevronRight size={22} /> להתחיל מחדש
    </button>
  </div>
);
