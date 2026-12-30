import { beforeEach, describe, expect, it, vi } from "vitest";

const key = "meu-mes:aparencia";
const load = () => import("./theme");
const painted = () => document.documentElement.dataset.theme;
const activeBars = () =>
  [...document.querySelectorAll("meta")].filter(({ media }) => media === "all").map(({ dataset }) => dataset.bar);

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  document.head.innerHTML =
    '<meta name="theme-color" data-bar="light"><meta name="theme-color" data-bar="dark">';
});

describe("theme", () => {
  it("follows the device until someone chooses", async () => {
    await load();
    expect(painted()).toBe("auto");
    expect(activeBars()).toEqual([]);
  });

  it("applies and remembers the choice", async () => {
    const { chooseTheme } = await load();
    chooseTheme("dark");
    expect(painted()).toBe("dark");
    expect(activeBars()).toEqual(["dark"]);
    expect(localStorage.getItem(key)).toBe("dark");
  });

  it("ignores an unknown saved value", async () => {
    localStorage.setItem(key, "roxo");
    await load();
    expect(painted()).toBe("auto");
  });
});
