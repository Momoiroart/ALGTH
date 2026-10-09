import { useSyncExternalStore } from 'react';

// Per-device choices (not per account): a shared school PC keeps its own setting for every child who signs in.
// Sound is on by default (Owner, 9 Oct 19:17); lite mode is off. Storage can be missing or blocked, so every read
// falls back to the default and every write is best effort.
export type DevicePrefs = { sound: boolean; lite: boolean; reducedMotion: boolean };
const KEYS = { sound: 'algth.sound', lite: 'algth.lite' } as const;
const REDUCE = '(prefers-reduced-motion: reduce)';
const listeners = new Set<() => void>();

function read(key: string, fallback: boolean): boolean {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v === '1'; } catch { return fallback; }
}
function reduced(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCE).matches;
}

let snapshot: DevicePrefs = { sound: true, lite: false, reducedMotion: false };
function refresh() {
  const next = { sound: read(KEYS.sound, snapshot.sound), lite: read(KEYS.lite, snapshot.lite), reducedMotion: reduced() };
  if (next.sound !== snapshot.sound || next.lite !== snapshot.lite || next.reducedMotion !== snapshot.reducedMotion) snapshot = next;
  applyRoot();
}
function applyRoot() {
  const root = typeof document === 'undefined' ? null : document.documentElement;
  if (root?.dataset) {
    root.dataset.motion = calm(snapshot) ? 'calm' : 'full';
    if (snapshot.lite) root.dataset.lite = ''; else delete root.dataset.lite;
  }
}

/** Calm motion: lite mode or the device's reduced-motion setting. Animations then jump to their end state. */
export const calm = (prefs: DevicePrefs = snapshot) => prefs.lite || prefs.reducedMotion;
export const getDevicePrefs = () => snapshot;

export function setDevicePref(key: 'sound' | 'lite', on: boolean) {
  try { localStorage.setItem(KEYS[key], on ? '1' : '0'); } catch { /* kept for this page only */ }
  snapshot = { ...snapshot, [key]: on };
  applyRoot();
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0 && typeof window !== 'undefined') {
    window.matchMedia?.(REDUCE).addEventListener?.('change', onOutside);
    window.addEventListener('storage', onOutside);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.matchMedia?.(REDUCE).removeEventListener?.('change', onOutside);
      window.removeEventListener('storage', onOutside);
    }
  };
}
// The OS setting or another tab changed a choice.
function onOutside() { refresh(); listeners.forEach(listener => listener()); }

export function useDevicePrefs(): DevicePrefs {
  return useSyncExternalStore(subscribe, getDevicePrefs, getDevicePrefs);
}

refresh();
