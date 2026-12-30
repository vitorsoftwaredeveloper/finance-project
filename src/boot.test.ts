import { beforeEach, expect, it, vi } from "vitest";
import page from "../index.html?raw";
import earlyScript from "../public/theme.js?raw";
import config from "../vite.config.ts?raw";
import styles from "./styles.css?raw";

const paintEarly = () => {
  delete document.documentElement.dataset.theme;
  new Function(earlyScript)();
  return document.documentElement.dataset.theme;
};

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  document.head.innerHTML = page.slice(page.indexOf("<head>") + 6, page.indexOf("</head>"));
});

it.each(["auto", "light", "dark"] as const)("paints the saved %s theme before the app loads", async (theme) => {
  const { chooseTheme } = await import("./store/theme");
  chooseTheme(theme);
  expect(paintEarly()).toBe(theme);
});

it.each(["light", "dark"] as const)("colours the browser bar like the %s page", async (theme) => {
  const { chooseTheme } = await import("./store/theme");
  chooseTheme(theme);
  const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  const active = bars.filter(({ media }) => media === "all").map(({ content }) => content.toLowerCase());
  const papers = [...styles.matchAll(/--paper: (#\w+)/g)].map(([, colour]) => colour);
  expect(active).toEqual([papers[theme === "light" ? 0 : 1]]);
});

it("opens the installed app in the colour of the page", () => {
  const [, paper] = /--paper: (#\w+)/.exec(styles) ?? [];
  const installed = [...config.matchAll(/(?:theme|background)_color: "(#\w+)"/g)].map(([, colour]) => colour?.toLowerCase());
  expect(installed).toEqual([paper, paper]);
});
