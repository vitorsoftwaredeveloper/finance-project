import { beforeEach, expect, it, vi } from "vitest";
import page from "../index.html?raw";
import earlyScript from "../public/theme.js?raw";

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

it("has one browser bar for each theme", async () => {
  const { chooseTheme } = await import("./store/theme");
  const activeBars = () =>
    [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].filter(({ media }) => media === "all").length;
  chooseTheme("light");
  expect(activeBars()).toBe(1);
  chooseTheme("dark");
  expect(activeBars()).toBe(1);
});
