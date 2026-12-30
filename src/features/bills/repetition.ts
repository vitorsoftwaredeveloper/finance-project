import { type Month, addMonths, monthNumber, monthsBetween } from "../../domain/calendar";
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

export function planOf(repetition: Repetition, month: Month, since: Month): { schedule: Schedule; startMonth: Month } | null {
  const schedule = toSchedule(repetition);
  if (schedule?.kind !== "installments") return schedule && { schedule, startMonth: schedule.kind === "once" ? month : since };
  const current = Number(repetition.installment);
  const firstOfAll = addMonths(month, 1 - current);
  const startMonth = firstOfAll > since ? firstOfAll : since;
  const first = current - monthsBetween(startMonth, month);
  return { schedule: first > 1 ? { ...schedule, first } : schedule, startMonth };
}
