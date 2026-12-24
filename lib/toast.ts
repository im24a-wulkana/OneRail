export type Toast = {
  id: number;
  title: string;
  action?: { label: string; run: () => void };
  leaving?: boolean;
};

const MAX = 3;
const EXIT_MS = 200;
const EMPTY: Toast[] = [];

let toasts: Toast[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

function set(next: Toast[]) {
  toasts = next;
  listeners.forEach((notify) => notify());
}

export const subscribeToasts = (onChange: () => void) => {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
};
export const getToasts = () => toasts;
export const getServerToasts = () => EMPTY;

/** Shows a short confirmation, newest in front, optionally with one action. */
export function toast(title: string, action?: Toast['action']) {
  set([...toasts, { id: nextId++, title, action }].slice(-MAX));
}

export function dismissToast(id: number) {
  if (!toasts.some((t) => t.id === id && !t.leaving)) return;
  set(toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), EXIT_MS);
}
