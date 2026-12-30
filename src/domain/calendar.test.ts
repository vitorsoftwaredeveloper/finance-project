import { afterEach, expect, it, vi } from "vitest";
import { today } from "./calendar";

afterEach(() => vi.useRealTimers());

it.each([
  ["2026-12-30T12:00:00", "2027-01-01"],
  ["2027-01-01T12:00:00", "2027-01-01"],
  ["2027-03-10T12:00:00", "2027-03-10"],
])("treats %s as %s", (clock, day) => {
  vi.useFakeTimers({ now: new Date(clock) });
  expect(today()).toBe(day);
});
