import { useSyncExternalStore } from "react";

export function createStore<T>(initial: T) {
  let current = initial;
  const listeners = new Set<() => void>();
  const get = () => current;
  const set = (next: T) => {
    current = next;
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const useCurrent = () => useSyncExternalStore(subscribe, get);
  return { get, set, useCurrent };
}
