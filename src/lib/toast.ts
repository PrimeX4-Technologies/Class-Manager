export type ToastTone = "ok" | "warn" | "danger";
export interface Toast {
  id: number;
  text: string;
  tone: ToastTone;
}

/** Messages for the top-right notifications. Call toast() from anywhere in client code. */
let list: Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const set = (next: Toast[]) => {
  list = next;
  listeners.forEach((l) => l());
};

export const dismiss = (id: number) => set(list.filter((t) => t.id !== id));

export function toast(text: string, tone: ToastTone = "ok") {
  const id = ++nextId;
  set([...list.slice(-3), { id, text, tone }]); // at most four on screen
  setTimeout(() => dismiss(id), tone === "danger" ? 6000 : 4000);
}

export const getToasts = () => list;
export function subscribe(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
