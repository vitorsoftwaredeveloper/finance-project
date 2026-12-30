import { expect, it } from "vitest";
import { formatMoney, parseMoney } from "./money";

it.each([
  ["42", 4_200],
  ["42,5", 4_250],
  ["12.50", 1_250],
  ["1.200", 120_000],
  ["R$ 1.234,56", 123_456],
  ["", null],
  ["abc", null],
  ["-5", null],
  ["9999999999999", null],
])("reads %s", (text, cents) => {
  expect(parseMoney(text)).toBe(cents);
});

it("never shows a minus sign on zero", () => {
  expect(formatMoney(-0)).toBe(formatMoney(0));
});
