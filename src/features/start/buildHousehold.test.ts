import { expect, it } from "vitest";
import { occurrencesIn } from "../../domain/occurrences";
import { parse, serialize } from "../../store/householdFile";
import type { Answers } from "./answers";
import { buildHousehold } from "./buildHousehold";

const bill = (name: string, dueDay: string, selected = true) => ({
  id: name,
  name,
  category: "casa" as const,
  selected,
  custom: false,
  cents: 10_000,
  dueDay,
  repetition: { kind: "monthly" as const },
});

const answers: Answers = {
  income: 500_000,
  incomeDay: "5",
  monthlyBills: [bill("Aluguel", "5"), bill("Luz", "20"), bill("Escola", "10", false)],
  weekly: null,
  yearlyBills: [],
  goalName: "",
  goalTarget: null,
  goalMonthly: null,
};

it("treats what was due before the first day as already settled", () => {
  const occurrences = occurrencesIn(buildHousehold(answers, "2027-01-12"), "2027-01");
  expect(occurrences.map(({ item, settledOn }) => [item.name, settledOn])).toEqual([
    ["Aluguel", "2027-01-05"],
    ["Salário", "2027-01-05"],
    ["Luz", null],
  ]);
});

it.each([
  ["", 1],
  ["0", 1],
  ["45", 31],
  ["1.5", 1],
])("never saves an impossible day when a step is skipped with day %j", (typed, saved) => {
  const household = buildHousehold({ ...answers, incomeDay: typed, monthlyBills: [bill("Aluguel", typed)] }, "2027-01-12");
  expect(household.items.map(({ dueDay }) => dueDay)).toEqual([saved, saved]);
  expect(parse(serialize(household, "2027-01-12")).ok).toBe(true);
});
