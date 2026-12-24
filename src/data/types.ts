/** Everything the gallery shows comes from JSON files that follow these types. */

export type TemplateId = 'phone' | 'city' | 'process' | 'data' | 'ai' | 'media' | 'scene';

export interface Category {
  id: string;
  title: string;
  icon: string;
  order: number;
  /** Name of a 5-product composition in layouts.json. Other counts pick by number. */
  layout: string;
}

export interface Highlight {
  icon: string;
  label: string;
}

export interface Metric {
  label: string;
  value: number;
  /** Shown before / after the number, e.g. "%" or "דק׳". */
  prefix?: string;
  suffix?: string;
  /** Used for rings and bars. Defaults to 100. */
  max?: number;
  /** For before/after comparisons. */
  before?: number;
  /** For trend charts. */
  series?: number[];
  isPlaceholder: boolean;
}

export interface ProductSection {
  id: string;
  /** Station name on the pink rail. */
  label: string;
  /** Lucide-based icon key, see icons/line.tsx */
  icon: string;
  /** Overrides the product template for this station. */
  view?: TemplateId;
  layout?: 'split' | 'wide';
  subtitle?: string;
  text?: string;
  highlights?: Highlight[];
  /** One small line under the text, outside the screen that is shown. */
  note?: string;
  /** The words on a button that starts a guided demonstration in the phone, or a button for each of several. */
  demo?: string | { id: string; label: string }[];
  /** A line that sends the visitor to the buttons in the picture. */
  call?: string;
  /** Overrides product.sceneConfig for this station. */
  config?: Record<string, unknown>;
}

export interface Product {
  id: string;
  categoryId: string;
  title: string;
  subtitle: string;
  description: string;
  /** Key in icons/products.tsx */
  icon: string;
  iconAnimation: string;
  template: TemplateId;
  sections: ProductSection[];
  highlights: Highlight[];
  metrics: Metric[];
  images: string[];
  videos: string[];
  sceneConfig: Record<string, unknown>;
  isPlaceholder: boolean;
  /** Taken out of the gallery, kept on file. */
  hidden?: boolean;
  sourcePresentation?: string;
  sourceSlides?: number[];
  order: number;
}

export interface Settings {
  attractSeconds: number;
  attractRotateSeconds: number;
  quality: 'auto' | 'high' | 'low';
  /** Sample products stay in their files and only show when this is on. */
  showPlaceholders: boolean;
}

/** x, y, r of the circle and the point its stream passes through, on a 1920x1080 frame. */
export interface Slot {
  x: number;
  y: number;
  r: number;
  via: [number, number];
}
