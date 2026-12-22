import type { ComponentType } from 'react';
import type { Product } from '../../data/types';
import { Assistant } from './Assistant';
import { Booking } from './Booking';
import { Chat } from './Chat';
import { Access, Call, Consent, CustomMedia } from './Special';
import { Languages } from './Languages';
import { Shots } from './Shots';
import { Voice } from './Voice';
import { Alerts, Document, Family, Quiz, Results, Select, Timeline } from './Lists';

export interface ScreenProps<C = Record<string, unknown>> {
  config: C;
  product: Product;
  /** On the overview the screen may play by itself; in a demo it waits for the visitor. */
  interactive: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const screens: Record<string, ComponentType<ScreenProps<any>>> = {
  assistant: Assistant,
  booking: Booking,
  chat: Chat,
  results: Results,
  select: Select,
  document: Document,
  timeline: Timeline,
  family: Family,
  quiz: Quiz,
  alerts: Alerts,
  call: Call,
  consent: Consent,
  access: Access,
  media: CustomMedia,
  shots: Shots,
  languages: Languages,
  voice: Voice,
};

export function PhoneScreen(props: ScreenProps) {
  const Screen = screens[String(props.config.screen)] ?? CustomMedia;
  return <Screen {...props} />;
}
