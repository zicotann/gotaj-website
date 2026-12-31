// Shared selection. Every component imports this same module, so they all
// read and write one list. The list is kept in localStorage so it survives reloads.

// Keep the old storage key so existing selections survive the change.
// Quantities are collected only on the RFQ form.

export type BasketItem = {
  /** key of formers.range.items in the i18n files */
  id: string;
};

const STORAGE_KEY = 'gotaj-quote-basket-v2';

type Listener = (items: BasketItem[]) => void;

const listeners = new Set<Listener>();

function load(): BasketItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as BasketItem[]) : [];
    if (!Array.isArray(parsed)) return [];
    const ids = new Set(parsed.map(item => item?.id).filter(id => typeof id === 'string' && id));
    return Array.from(ids, id => ({ id }));
  } catch {
    return [];
  }
}

let items: BasketItem[] = load();

function emit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // storage full or blocked: the basket still works for this page view
  }
  listeners.forEach((fn) => fn(items));
}

export function getItems(): BasketItem[] {
  return items;
}

export function addItem(item: BasketItem) {
  if (items.some(i => i.id === item.id)) return;
  items = [...items, { id: item.id }];
  emit();
}

export function removeItem(id: string) {
  items = items.filter((i) => i.id !== id);
  emit();
}

export function clearBasket() {
  items = [];
  emit();
}

/** Calls fn now and whenever the basket changes. Returns an unsubscribe function. */
export function subscribe(fn: Listener): () => void {
  listeners.add(fn);
  fn(items);
  return () => listeners.delete(fn);
}

// Back/forward navigation can restore a page with an older selection.
if (typeof window !== 'undefined') {
  const refresh = () => {
    items = load();
    listeners.forEach(fn => fn(items));
  };
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  window.addEventListener('storage', e => { if (!e.key || e.key === STORAGE_KEY) refresh(); });
}
