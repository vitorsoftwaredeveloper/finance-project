import {
  type Day,
  type Month,
  dayIn,
  monthNumber,
  monthOf,
  monthsBetween,
  monthsFrom,
} from "./calendar";
import { type Household, type PlannedItem, amountIn } from "./household";
import type { Cents } from "./money";

export type Occurrence = {
  key: string;
  item: PlannedItem;
  month: Month;
  due: Day;
  cents: Cents;
  settledOn: Day | null;
};

export const isSkipped = ({ cents, settledOn }: Occurrence) => settledOn !== null && cents === 0;

const occurrenceKey = (item: PlannedItem, month: Month) => `${month}/${item.id}`;

export const installmentIn = (item: PlannedItem, month: Month) =>
  monthsBetween(item.startMonth, month) + ((item.schedule.kind === "installments" && item.schedule.first) || 1);

function happensIn(item: PlannedItem, month: Month) {
  if (month < item.startMonth || (item.endMonth && month > item.endMonth)) return false;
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

export function occurrencesIn(household: Household, month: Month): Occurrence[] {
  return household.items
    .filter((item) => happensIn(item, month))
    .map((item) => {
      const key = occurrenceKey(item, month);
      const record = household.records[key];
      return {
        key,
        item,
        month,
        due: dayIn(month, item.dueDay),
        cents: record?.cents ?? amountIn(item.amounts, month),
        settledOn: record?.settledOn ?? null,
      };
    })
    .sort((a, b) => a.due.localeCompare(b.due) || a.item.name.localeCompare(b.item.name));
}

export const billsIn = (household: Household, month: Month) =>
  occurrencesIn(household, month).filter(({ item }) => item.direction === "out");

export const yearlyBillsFrom = (household: Household, month: Month) =>
  monthsFrom(month, 24)
    .flatMap((each) => billsIn(household, each))
    .filter((bill) => bill.item.schedule.kind === "yearly" && !isSkipped(bill))
    .filter(({ item }, index, all) => all.findIndex((each) => each.item.id === item.id) === index);

export const incomesIn = (household: Household, month: Month) =>
  occurrencesIn(household, month).filter(({ item }) => item.direction === "in");

export const unpaidBillsIn = (household: Household, month: Month) =>
  billsIn(household, month).filter(({ settledOn }) => !settledOn);

export const pendingIncomesIn = (household: Household, month: Month) =>
  incomesIn(household, month).filter(({ settledOn }) => !settledOn);

function monthsBefore(household: Household, month: Month) {
  const start = monthOf(household.startedOn);
  return monthsFrom(start, monthsBetween(start, month));
}

export const unpaidBillsBefore = (household: Household, month: Month) =>
  monthsBefore(household, month).flatMap((each) => unpaidBillsIn(household, each));

export const pendingIncomesBefore = (household: Household, month: Month) =>
  monthsBefore(household, month).flatMap((each) => pendingIncomesIn(household, each));
