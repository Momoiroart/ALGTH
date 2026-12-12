import type { ComponentType } from 'react';
import type { MapLesson } from '../courseMapModel';

// Keep the design SVGs as offline sources only. Emit one external URL for each painted plate and pin.
const images = import.meta.glob<string>('./expansion-art/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
export const atlasImage = (key: string) =>
  images[`./expansion-art/${key}.webp`]!;

export type MarkerArt = {
  still: string;
  completed?: string;
  Active?: ComponentType<{ lesson: MapLesson }>;
};
const markers: Partial<Record<string, MarkerArt>> = {};
export const markerFor = (slug: string): MarkerArt => markers[slug] ?? { still: atlasImage(slug) };
