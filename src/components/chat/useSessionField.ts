import { useSyncExternalStore } from 'react';

const values = new Map<string, string>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// Share draft fields across chat, samples and quotations in this tab only.
export function useSessionField(key: string, fallback = '') {
  const value = useSyncExternalStore(subscribe, () => {
    if (!values.has(key)) {
      try { values.set(key, sessionStorage.getItem(key) ?? fallback); }
      catch { values.set(key, fallback); }
    }
    return values.get(key)!;
  });
  function update(next: string) {
    values.set(key, next);
    try { sessionStorage.setItem(key, next); } catch { /* Private browsing */ }
    listeners.forEach(listener => listener());
  }
  return [value, update] as const;
}
