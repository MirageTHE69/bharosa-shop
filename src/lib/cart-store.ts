import type { CartItem } from '@/components/CartDrawer';

// Basket kept in localStorage so it survives refreshes and the sign-in redirect.
// Exposed as an external store for useSyncExternalStore (server snapshot = empty).

const KEY = 'bharosa.cart.v1';
const EMPTY: CartItem[] = [];
let items: CartItem[] | null = null;
const listeners = new Set<() => void>();

function load(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i?.product?.id && i.quantity > 0) : [];
  } catch {
    return [];
  }
}

export const cartStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        items = load();
        listener();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
  getSnapshot(): CartItem[] {
    if (items === null) items = load();
    return items;
  },
  getServerSnapshot(): CartItem[] {
    return EMPTY;
  },
  set(updater: (prev: CartItem[]) => CartItem[]) {
    items = updater(cartStore.getSnapshot());
    try {
      window.localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // Storage unavailable (private mode / quota): keep the in-memory basket.
    }
    listeners.forEach((l) => l());
  },
};
