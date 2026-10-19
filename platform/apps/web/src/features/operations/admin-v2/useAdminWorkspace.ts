import { useState } from 'react';
import { readPreference, writePreference } from './preference';

export function useAdminWorkspace(userId: string | undefined, allowed: boolean) {
  const [choice, setChoice] = useState<{ userId: string; enabled: boolean } | null>(null);
  let stored = false;
  try { stored = readPreference(window.localStorage, userId); } catch { /* Storage unavailable. */ }
  const enabled = allowed && !!userId && (choice?.userId === userId ? choice.enabled : stored);
  const toggle = () => {
    if (!allowed || !userId) return;
    const next = !enabled;
    try { writePreference(window.localStorage, userId, next); } catch { /* Session-only choice. */ }
    setChoice({ userId, enabled: next });
  };
  return { enabled, toggle };
}
