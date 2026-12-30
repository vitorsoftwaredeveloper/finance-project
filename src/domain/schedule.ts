import { type Month, addMonths, earlierMonth, laterMonth, monthNumber, monthsBetween, monthsUntil } from "./calendar";
import type { PlannedItem, Schedule } from "./household";

type Installments = Extract<Schedule, { kind: "installments" }>;

export type Repetition =
  | Exclude<Schedule, Installments>
  | (Omit<Installments, "first"> & { current: number });

type Plan = Pick<PlannedItem, "schedule" | "startMonth">;

export const repeats = ({ schedule }: PlannedItem) => schedule.kind !== "once";

export const canPause = ({ schedule }: PlannedItem) => schedule.kind === "monthly" || schedule.kind === "yearly";

export const installmentIn = ({ schedule, startMonth }: Plan, month: Month) =>
  monthsBetween(startMonth, month) + (schedule.kind === "installments" ? schedule.first : 1);

export const isActiveIn = ({ startMonth, endMonth }: PlannedItem, month: Month) =>
  startMonth <= month && (!endMonth || month <= endMonth);

export function happensIn(item: PlannedItem, month: Month) {
  if (!isActiveIn(item, month)) return false;
  switch (item.schedule.kind) {
    case "monthly":
      return true;
    case "yearly":
      return item.schedule.monthNumber === monthNumber(month);
    case "installments":
      return installmentIn(item, month) <= item.schedule.count;
    case "once":
      return month === item.startMonth;
  }
}

export function planSince(repetition: Repetition, month: Month, since: Month): Plan {
  if (repetition.kind === "once") return { schedule: repetition, startMonth: month };
  if (repetition.kind !== "installments") return { schedule: repetition, startMonth: since };
  const { current, ...installments } = repetition;
  const startMonth = laterMonth(addMonths(month, 1 - current), since);
  return { schedule: { ...installments, first: current - monthsBetween(startMonth, month) }, startMonth };
}

export const planNew = (repetition: Repetition, month: Month, currentMonth: Month) =>
  planSince(repetition, month, repetition.kind === "monthly" ? month : earlierMonth(month, currentMonth));

export function planChanged(item: PlannedItem, repetition: Repetition, month: Month, currentMonth: Month) {
  const plan = planSince(repetition, month, item.startMonth);
  const pastMonths = monthsUntil(item.startMonth, earlierMonth(month, currentMonth));
  const addsPastMonths = pastMonths.some((each) => happensIn({ ...item, ...plan }, each) && !happensIn(item, each));
  return addsPastMonths
    ? { plan: planNew(repetition, month, currentMonth), startsOver: true }
    : { plan, startsOver: false };
}
