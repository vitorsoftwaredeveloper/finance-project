import { expect, it } from "vitest";
import { formatMoney, parseMoney } from "./money";

it.each([
  ["42", 4_200],
  ["42,5", 4_250],
  ["12.50", 1_250],
  ["1.200", 120_000],
  ["R$ 1.234,56", 123_456],
  ["1.234.567", 123_456_700],
  ["1.234.50", 123_450],
  ["1.234,5", 123_450],
  ["12,", 1_200],
  ["12.", 1_200],
  [".5", null],
  ["1.2.3", null],
  ["12.34.56", null],
  ["15.9999", null],
  ["1,234.56", null],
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
