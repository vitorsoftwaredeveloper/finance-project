import { expect, it } from "vitest";
import { monthsFrom } from "../../domain/calendar";
import { inTheRed } from "./wording";

const months = monthsFrom("2027-01", 13);

it.each<[string[], string | null]>([
  [[], null],
  [months, "o ano todo"],
  [["2027-01"], "em janeiro"],
  [months.slice(0, 12), "até dezembro"],
  [months.slice(3), "a partir de abril"],
  [["2028-01"], "em janeiro de 2028"],
  [["2027-03", "2027-04", "2027-05"], "de março a maio"],
  [["2027-03", "2027-06"], "em 2 meses"],
])("names when the bank is in the red: %j", (red, period) => {
  const year = months.map((month) => ({ month, closing: red.includes(month) ? -1 : 0 }));
  expect(inTheRed(year, "2027-01")).toBe(period && `Banco no vermelho ${period}`);
});
