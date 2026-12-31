import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const collapsedNow = async () => {
  vi.resetModules();
  const { useMenuCollapsed } = await import("./menu");
  return renderHook(useMenuCollapsed).result.current;
};

beforeEach(() => localStorage.clear());

it("remembers the menu the way it was left", async () => {
  expect(await collapsedNow()).toBe(false);
  (await import("./menu")).collapseMenu(true);
  expect(await collapsedNow()).toBe(true);
  (await import("./menu")).collapseMenu(false);
  expect(await collapsedNow()).toBe(false);
});
