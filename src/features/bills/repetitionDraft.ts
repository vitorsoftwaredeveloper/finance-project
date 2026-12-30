import { type Month, monthNumber } from "../../domain/calendar";
import type { PlannedItem, Schedule } from "../../domain/household";
import { type Repetition, installmentIn } from "../../domain/schedule";

export type RepetitionDraft = {
  kind: Schedule["kind"] | null;
  yearlyMonth: string;
  installment: string;
  installmentCount: string;
};

export const newRepetition = (kind: RepetitionDraft["kind"], month: Month): RepetitionDraft => ({
  kind,
  yearlyMonth: String(monthNumber(month)),
  installment: "1",
  installmentCount: "",
});

export function repetitionOf(item: PlannedItem, month: Month): RepetitionDraft {
  const { schedule } = item;
  const draft = newRepetition(schedule.kind, month);
  return schedule.kind === "installments"
    ? { ...draft, installment: String(installmentIn(item, month)), installmentCount: String(schedule.count) }
    : draft;
}

export function toRepetition({ kind, yearlyMonth, installment, installmentCount }: RepetitionDraft): Repetition | null {
  switch (kind) {
    case null:
      return null;
    case "yearly":
      return { kind, monthNumber: Number(yearlyMonth) };
    case "installments":
      return { kind, count: Number(installmentCount), current: Number(installment) };
    default:
      return { kind };
  }
}

export const sameRepetition = (a: RepetitionDraft, b: RepetitionDraft) =>
  JSON.stringify(toRepetition(a)) === JSON.stringify(toRepetition(b));
