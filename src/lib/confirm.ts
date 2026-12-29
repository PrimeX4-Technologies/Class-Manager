export interface Confirm {
  title: string;
  text: string;
  /** Label of the button that goes ahead, e.g. "Delete". */
  action: string;
}
type Pending = Confirm & { done: (ok: boolean) => void };

let current: Pending | null = null;
const listeners = new Set<() => void>();
const set = (next: Pending | null) => {
  current = next;
  listeners.forEach((l) => l());
};

/** Shows a warning pop-up. Resolves true only if the person goes ahead. */
export const confirm = (c: Confirm) =>
  new Promise<boolean>((resolve) => {
    current?.done(false);
    set({ ...c, done: resolve });
  });

export function answer(ok: boolean) {
  current?.done(ok);
  set(null);
}
export const getConfirm = () => current;
export function subscribeConfirm(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
