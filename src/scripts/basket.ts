// Shared quote basket. Every component imports this same module, so they all
// read and write one list. The list is kept in localStorage so it survives reloads.

// Only the id and quantity are stored. Names come from the page, in its language.

export type BasketItem = {
  /** key of formers.range.items in the i18n files */
  id: string;
  qty: number;
};

const STORAGE_KEY = 'gotaj-quote-basket-v2';

type Listener = (items: BasketItem[]) => void;

const listeners = new Set<Listener>();

function load(): BasketItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as BasketItem[]) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i && i.id && i.qty > 0) : [];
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

export function totalQty(list: BasketItem[] = items): number {
  return list.reduce((sum, i) => sum + i.qty, 0);
}

/** Adds one of a former, or increases its quantity if it is already in the basket. */
export function addItem(item: Omit<BasketItem, 'qty'>, qty = 1) {
  const existing = items.find((i) => i.id === item.id);
  if (existing) {
    existing.qty += qty;
  } else {
    items = [...items, { ...item, qty }];
  }
  emit();
}

export function setQty(id: string, qty: number) {
  if (qty < 1) return removeItem(id);
  items = items.map((i) => (i.id === id ? { ...i, qty } : i));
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
