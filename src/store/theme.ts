import { useSyncExternalStore } from "react";

export const themes = ["auto", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

const storageKey = "meu-mes:aparencia";

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(storageKey);
    return themes.find((each) => each === saved) ?? "auto";
  } catch {
    return "auto";
  }
}

function browserBarMedia(theme: Theme, barTheme: string | undefined) {
  if (theme === "auto") return `(prefers-color-scheme: ${barTheme})`;
  return theme === barTheme ? "all" : "not all";
}

function paint(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.media = browserBarMedia(theme, meta.dataset.bar);
  });
}

let current = readTheme();
const listeners = new Set<() => void>();
paint(current);

function show(theme: Theme) {
  current = theme;
  paint(theme);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

window.addEventListener("storage", ({ key }) => {
  if (key === storageKey || key === null) show(readTheme());
});

export function chooseTheme(theme: Theme) {
  show(theme);
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    return;
  }
}

export const useTheme = () => useSyncExternalStore(subscribe, () => current);
