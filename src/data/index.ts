import { lite } from '../hooks/device';
import categoriesJson from './categories.json';
import layoutsJson from './layouts.json';
import settingsJson from './settings.json';
import type { Category, Product, Settings, Slot } from './types';

const files = import.meta.glob<Product>('./products/*/*.json', { eager: true, import: 'default' });

export const categories: Category[] = [...categoriesJson].sort((a, b) => a.order - b.order);

export const defaultSettings = settingsJson as Settings;

export const products: Product[] = Object.values(files)
  .filter((p) => !p.hidden)
  .filter((p) => defaultSettings.showPlaceholders || !p.isPlaceholder)
  .sort((a, b) => a.order - b.order);

const byCategory = new Map(
  categories.map((c) => [c.id, products.filter((p) => p.categoryId === c.id)]),
);

export const productsOf = (categoryId: string): Product[] => byCategory.get(categoryId) ?? [];

export const findProduct = (id: string | undefined): Product | undefined =>
  products.find((p) => p.id === id);

const layouts = layoutsJson as unknown as Record<string, Slot[]>;
const byCount = ['', 'one', 'two', 'three', 'four', 'five-a', 'six', 'seven', 'eight', 'nine'];

/** The category's own composition when it fits the number of products, otherwise the one for that count. */
export function layoutFor(category: Category): Slot[] {
  const count = productsOf(category.id).length;
  const own = layouts[category.layout];
  if (own?.length === count) return own;
  const name = byCount[Math.min(count, byCount.length - 1)];
  return layouts[`${name}-${category.id}`] ?? layouts[name] ?? [];
}

/** More products than the largest composition are not shown, so say so while developing. */
export const MAX_PER_CATEGORY = byCount.length - 1;

const STORAGE_KEY = 'digitech27.settings';

export function loadSettings(): Settings {
  let saved: Partial<Settings> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    /* storage can be blocked on a kiosk; the file defaults still apply */
  }
  const merged = { ...defaultSettings, ...saved };
  const override = Number(new URLSearchParams(location.search).get('attract'));
  if (override > 0) merged.attractSeconds = override;
  if (lite) merged.quality = 'low';
  const quality = new URLSearchParams(location.search).get('quality');
  if (quality === 'high' || quality === 'low') merged.quality = quality;
  return merged;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* not persisted, still applied for this session */
  }
}

/** Public asset paths stay relative, so the site works from any folder and from file://. */
export const asset = (path: string): string =>
  /^(https?:|data:|blob:)/.test(path) ? path : `./${path.replace(/^\.?\//, '')}`;
