import { X } from 'lucide-react';
import { defaultSettings } from '../data';
import type { Settings } from '../data/types';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
}

const QUALITY: [Settings['quality'], string][] = [
  ['auto', 'אוטומטית'],
  ['high', 'גבוהה'],
  ['low', 'חסכונית'],
];

export function SettingsPanel({ settings, onChange, onClose }: Props) {
  const range = (key: 'attractSeconds' | 'attractRotateSeconds', label: string, min: number, max: number, step: number) => (
    <label className="setting">
      <span>
        {label} <b>{settings[key]} שניות</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={settings[key]}
        onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value) })}
      />
    </label>
  );
  return (
    <div className="settings-veil" onClick={onClose}>
      <div className="settings" role="dialog" aria-label="הגדרות העמדה" onClick={(e) => e.stopPropagation()}>
        <h2>הגדרות העמדה</h2>
        <button className="settings-close" onClick={onClose} aria-label="סגירה">
          <X size={28} />
        </button>
        {range('attractSeconds', 'מעבר למצב המתנה אחרי', 15, 300, 15)}
        {range('attractRotateSeconds', 'החלפת קטגוריה במצב המתנה כל', 6, 30, 1)}
        <div className="setting">
          <span>איכות גרפית</span>
          <div className="segmented">
            {QUALITY.map(([id, label]) => (
              <button key={id} className={settings.quality === id ? 'is-on' : ''} onClick={() => onChange({ ...settings, quality: id })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <button className="text-button" onClick={() => onChange(defaultSettings)}>
          חזרה לברירת המחדל
        </button>
      </div>
    </div>
  );
}
