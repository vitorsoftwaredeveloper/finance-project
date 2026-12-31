import { createStore } from "./externalStore";
import { safely } from "./safely";

const storageKey = "meu-mes:menu";
const collapsedValue = "retraido";

const readCollapsed = () => safely(() => localStorage.getItem(storageKey), null) === collapsedValue;

const store = createStore(readCollapsed());

window.addEventListener("storage", ({ key }) => {
  if (key === storageKey || key === null) store.set(readCollapsed());
});

export function collapseMenu(collapsed: boolean) {
  store.set(collapsed);
  safely(() => (collapsed ? localStorage.setItem(storageKey, collapsedValue) : localStorage.removeItem(storageKey)), undefined);
}

export const useMenuCollapsed = store.useCurrent;
