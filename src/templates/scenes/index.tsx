import type { ComponentType } from 'react';
import type { Product } from '../../data/types';
import type { TemplateProps } from '../index';
import { Assist } from './Assist';
import { Clinic } from './Clinic';
import { Devices } from './Devices';
import { Growth } from './Growth';
import { Mind } from './Mind';
import { Night } from './Night';
import { Principles } from './Principles';
import { Router } from './Router';
import { Sharing } from './Sharing';
import { Workshops } from './Workshops';

export interface SceneProps {
  config: Record<string, unknown>;
  product: Product;
}

const scenes: Record<string, ComponentType<SceneProps>> = {
  workshops: Workshops,
  growth: Growth,
  router: Router,
  assist: Assist,
  devices: Devices,
  principles: Principles,
  sharing: Sharing,
  night: Night,
  clinic: Clinic,
  mind: Mind,
};

/** Template G. Moving pictures drawn for one product, or for one kind of story. */
export function SceneView({ config, product }: TemplateProps) {
  const Scene = scenes[String(config.scene)];
  return Scene ? <Scene config={config} product={product} /> : null;
}
