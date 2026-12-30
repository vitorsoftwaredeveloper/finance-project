import { type Day, monthOf } from "../../domain/calendar";
import { saveGoal } from "../../domain/goals";
import { type Change, type Household, firstMonth, newGoal, newHousehold } from "../../domain/household";
import { addItem, settle } from "../../domain/itemChanges";
import { isLate, occurrencesIn } from "../../domain/occurrences";
import type { Answers } from "./answers";

const settleBeforeStart: Change = (household) =>
  occurrencesIn(household, firstMonth(household))
    .filter((occurrence) => isLate(occurrence, household.startedOn))
    .reduce((current, occurrence) => settle(occurrence, occurrence.due)(current), household);

export function buildHousehold(answers: Answers, startedOn: Day): Household {
  const month = monthOf(startedOn);
  const sinceStart = { month, currentMonth: month };
  const incomes = answers.income
    ? [
        addItem({
          name: "Salário",
          direction: "in",
          category: "outros",
          cents: answers.income,
          dueDay: Number(answers.incomeDay),
          repetition: { kind: "monthly" },
          ...sinceStart,
        }),
      ]
    : [];
  const bills = [...answers.monthlyBills, ...answers.yearlyBills].flatMap(
    ({ selected, name, category, cents, dueDay, repetition }) =>
      selected && cents && name.trim()
        ? [addItem({ name: name.trim(), direction: "out", category, cents, dueDay: Number(dueDay), repetition, ...sinceStart })]
        : [],
  );
  const goals: Change[] = answers.goalTarget
    ? [
        saveGoal(
          newGoal(answers.goalName.trim() || "Meu sonho", { kind: "amount", cents: answers.goalTarget }, [
            { from: month, cents: answers.goalMonthly ?? 0 },
          ]),
        ),
      ]
    : [];
  return [...incomes, ...bills, ...goals, settleBeforeStart].reduce(
    (household, apply) => apply(household),
    newHousehold(startedOn, answers.weekly ?? 0),
  );
}
