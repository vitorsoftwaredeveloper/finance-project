import { type Month, addMonths, monthNumber } from "../../domain/calendar";
import type { PlannedItem, Schedule } from "../../domain/household";
import { installmentIn } from "../../domain/occurrences";

export type Repetition = {
  kind: Schedule["kind"] | null;
  yearlyMonth: string;
  installment: string;
  installmentCount: string;
};

export const newRepetition = (kind: Repetition["kind"], month: Month): Repetition => ({
  kind,
  yearlyMonth: String(monthNumber(month)),
  installment: "1",
  installmentCount: "",
});

export function repetitionOf(item: PlannedItem, month: Month): Repetition {
  const { schedule } = item;
  const repetition = newRepetition(schedule.kind, month);
  return schedule.kind === "installments"
    ? { ...repetition, installment: String(installmentIn(item, month)), installmentCount: String(schedule.count) }
    : repetition;
}

export const sameRepetition = (a: Repetition, b: Repetition) =>
  JSON.stringify([toSchedule(a), a.installment]) === JSON.stringify([toSchedule(b), b.installment]);

export function toSchedule({ kind, yearlyMonth, installmentCount }: Repetition): Schedule | null {
  switch (kind) {
    case null:
      return null;
    case "yearly":
      return { kind, monthNumber: Number(yearlyMonth) };
    case "installments":
      return { kind, count: Number(installmentCount) };
    default:
      return { kind };
  }
}

export function startMonthOf({ kind, installment }: Repetition, month: Month, repeatingSince: Month) {
  if (kind === "installments") return addMonths(month, 1 - Number(installment));
  return kind === "once" ? month : repeatingSince;
}
