import { useSyncExternalStore } from 'react';

// Per-device choices (not per account): a shared school PC keeps its own setting for every child who signs in.
// Sound is on by default (Owner, 9 Oct 19:17); lite mode is off. Storage can be missing or blocked, so every read
// falls back to the default and every write is best effort.
// Student v2 (brief section 10, opt-in per device): `look` turns on the new look; under it `motion` (Off = calm),
// `readAloud` and `graphics` (Auto / Full / Lite) are separate settings. With the new look off, everything behaves as
// before: Motion and Auto never change anything and the Lite switch applies at once.
export type Graphics = 'auto' | 'full' | 'lite';
export type DevicePrefs = {
  sound: boolean; typingSound: boolean;
  /** Lite in effect now (html[data-lite]). */
  lite: boolean;
  /** Calm in effect: the OS asks for reduced motion, or (new look) Motion is off. */
  reducedMotion: boolean;
  look: boolean; motion: boolean; readAloud: boolean;
  /** The stored choice; under the new look it takes effect at the next screen change. */
  graphics: Graphics;
  /** Auto measured this device as too slow for 3D (kept for the session). */
  autoLite: boolean;
  osReducedMotion: boolean;
};
type Flag = 'sound' | 'typingSound' | 'look' | 'motion' | 'readAloud';
const KEYS = { sound: 'algth.sound', typingSound: 'algth.typingSound', lite: 'algth.lite', look: 'algth.look', motion: 'algth.motion', readAloud: 'algth.readAloud' } as const;
const REDUCE = '(prefers-reduced-motion: reduce)';
const listeners = new Set<() => void>();

function read(key: string, fallback: boolean): boolean {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v === '1'; } catch { return fallback; }
}
// algth.lite keeps today's '1' (Lite) and '0' (Full) so older builds read it the same; 'auto' or nothing is Auto.
function readGraphics(fallback: Graphics): Graphics {
  try { const v = localStorage.getItem(KEYS.lite); return v === '1' ? 'lite' : v === '0' ? 'full' : 'auto'; } catch { return fallback; }
}
function reduced(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCE).matches;
}

let autoLite = false;
let snapshot: DevicePrefs = { sound: true, typingSound: true, lite: false, reducedMotion: false, look: false, motion: true, readAloud: false, graphics: 'auto', autoLite: false, osReducedMotion: false };
/** Recomputes the effective fields; `liteNow` applies the graphics choice (otherwise Lite waits for a screen change). */
function derive(p: DevicePrefs, liteNow: boolean): DevicePrefs {
  return { ...p, autoLite, reducedMotion: p.osReducedMotion || (p.look && !p.motion), lite: liteNow ? p.graphics === 'lite' || (p.look && p.graphics === 'auto' && autoLite) : p.lite };
}
function commit(next: DevicePrefs) {
  if ((Object.keys(next) as (keyof DevicePrefs)[]).some(key => next[key] !== snapshot[key])) snapshot = next;
  applyRoot();
}
let loaded = false;
function refresh() {
  const look = read(KEYS.look, snapshot.look);
  const next = derive({ ...snapshot, sound: read(KEYS.sound, snapshot.sound), typingSound: read(KEYS.typingSound, snapshot.typingSound), look,
    motion: read(KEYS.motion, snapshot.motion), readAloud: read(KEYS.readAloud, snapshot.readAloud), graphics: readGraphics(snapshot.graphics), osReducedMotion: reduced() },
  // Another tab's Graphics choice waits for this tab's next screen change under the new look (never mid-screen).
  !loaded || !look);
  loaded = true;
  commit(next);
}
function applyRoot() {
  const root = typeof document === 'undefined' ? null : document.documentElement;
  if (root?.dataset) {
    root.dataset.motion = calm(snapshot) ? 'calm' : 'full';
    if (snapshot.lite) root.dataset.lite = ''; else delete root.dataset.lite;
    if (snapshot.look) root.dataset.look = 'v2'; else delete root.dataset.look;
    // Reduced motion on its own (the device's setting or Motion off), apart from Lite: Graphics Lite's flat Luau world keeps
    // its motion under Lite's calm rule and stops only for this.
    if (snapshot.reducedMotion) root.dataset.reduced = ''; else delete root.dataset.reduced;
  }
}
function notify() { listeners.forEach(listener => listener()); }

/** Calm motion: lite mode, the device's reduced-motion setting or (new look) Motion off. Animations then jump to their end state. */
export const calm = (prefs: DevicePrefs = snapshot) => prefs.lite || prefs.reducedMotion;
export const getDevicePrefs = () => snapshot;

export function setDevicePref(key: Flag | 'lite', on: boolean) {
  const k = key === 'lite' ? 'lite' : key;
  try { localStorage.setItem(KEYS[k], on ? '1' : '0'); } catch { /* kept for this page only */ }
  // Today's Lite switch (the old look) applies at once, as before.
  commit(derive(key === 'lite' ? { ...snapshot, graphics: on ? 'lite' : 'full' } : { ...snapshot, [key]: on }, key === 'lite' || key === 'look'));
  notify();
}

/** The new look's Graphics choice: stored now, applied at the next screen change (brief section 10, Owner 19 Oct). */
export function setGraphics(graphics: Graphics) {
  try { if (graphics === 'auto') localStorage.removeItem(KEYS.lite); else localStorage.setItem(KEYS.lite, graphics === 'lite' ? '1' : '0'); } catch { /* kept for this page only */ }
  commit(derive({ ...snapshot, graphics }, !snapshot.look));
  notify();
}

/** Called on every route change: applies a waiting Graphics choice, and Auto's Lite once this page measured 3D as too slow. */
export function screenChange(measuredLite: boolean) {
  if (measuredLite) autoLite = true;
  const before = snapshot;
  commit(derive(snapshot, true));
  if (snapshot !== before) notify();
}

export function subscribeDevicePrefs(listener: () => void) {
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
function onOutside() { refresh(); notify(); }

export function useDevicePrefs(): DevicePrefs {
  return useSyncExternalStore(subscribeDevicePrefs, getDevicePrefs, getDevicePrefs);
}

refresh();
