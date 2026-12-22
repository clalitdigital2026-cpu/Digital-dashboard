import { lazy, type ComponentType } from 'react';
import type { Product, ProductSection, Settings, TemplateId } from '../data/types';
import { DataView } from './DataView';
import { MediaView } from './MediaView';
import { PhoneView } from './PhoneView';
import { ProcessView } from './ProcessView';
import { SceneView } from './scenes';

export interface TemplateProps {
  product: Product;
  section: ProductSection;
  config: Record<string, unknown>;
  layout: 'split' | 'wide';
  quality: Settings['quality'];
  /** Opens another station of the same product. */
  onStation: (id: string) => void;
}

const loadCity = () => import('./CityView');
const loadAi = () => import('./AiView');

/** The only place that connects template names in the JSON files to components. */
export const templates: Record<TemplateId, ComponentType<TemplateProps>> = {
  phone: PhoneView,
  process: ProcessView,
  data: DataView,
  media: MediaView,
  scene: SceneView,
  city: lazy(loadCity),
  ai: lazy(loadAi),
};

export const wideByDefault = new Set<TemplateId>(['process', 'media', 'scene']);

/** 3D code is fetched once the first product page is open, before anyone asks for it. */
export const preloadTemplates = (): void => {
  // A failure here is not an error yet: the page that needs the file asks again.
  loadCity().catch(() => undefined);
  loadAi().catch(() => undefined);
};
