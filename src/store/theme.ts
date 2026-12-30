import { createStore } from "./externalStore";
import { safely } from "./safely";

export const themes = ["auto", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

const storageKey = "meu-mes:aparencia";

const readTheme = () => {
  const saved = safely(() => localStorage.getItem(storageKey), null);
  return themes.find((each) => each === saved) ?? "auto";
};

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

const store = createStore<Theme>(readTheme());
paint(store.get());

function show(theme: Theme) {
  paint(theme);
  store.set(theme);
}

window.addEventListener("storage", ({ key }) => {
  if (key === storageKey || key === null) show(readTheme());
});

export function chooseTheme(theme: Theme) {
  show(theme);
  safely(() => localStorage.setItem(storageKey, theme), undefined);
}

export const useTheme = store.useCurrent;
