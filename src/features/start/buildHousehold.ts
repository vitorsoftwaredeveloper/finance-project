import { type Day, monthOf } from "../../domain/calendar";
import { type Change, addItem, saveGoal, settle } from "../../domain/changes";
import { type Household, newHousehold, newId } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { occurrencesIn } from "../../domain/occurrences";
import type { DraftBill } from "./SuggestionStep";

export type Answers = {
  income: Cents | null;
  incomeDay: string;
  monthlyBills: DraftBill[];
  weekly: Cents | null;
  yearlyBills: DraftBill[];
  goalName: string;
  goalTarget: Cents | null;
  goalMonthly: Cents | null;
};

const settleBeforeStart: Change = (household) =>
  occurrencesIn(household, monthOf(household.startedOn))
    .filter(({ due }) => due < household.startedOn)
    .reduce((current, occurrence) => settle(occurrence, occurrence.due)(current), household);

export function buildHousehold(answers: Answers, startedOn: Day): Household {
  const startMonth = monthOf(startedOn);
  const incomes = answers.income
    ? [
        addItem({
          name: "Salário",
          direction: "in",
          category: "outros",
          cents: answers.income,
          dueDay: Number(answers.incomeDay),
          schedule: { kind: "monthly" },
          startMonth,
        }),
      ]
    : [];
  const bills = [...answers.monthlyBills, ...answers.yearlyBills].flatMap(
    ({ selected, name, category, cents, dueDay, schedule }) =>
      selected && cents && name.trim()
        ? [addItem({ name: name.trim(), direction: "out", category, cents, dueDay: Number(dueDay), schedule, startMonth })]
        : [],
  );
  const goals: Change[] = answers.goalTarget
    ? [
        saveGoal({
          id: newId(),
          name: answers.goalName.trim() || "Meu sonho",
          target: { kind: "amount", cents: answers.goalTarget },
          monthly: [{ from: startMonth, cents: answers.goalMonthly ?? 0 }],
          contributions: [],
        }),
      ]
    : [];
  return [...incomes, ...bills, ...goals, settleBeforeStart].reduce(
    (household, apply) => apply(household),
    newHousehold(startedOn, answers.weekly ?? 0),
  );
}
