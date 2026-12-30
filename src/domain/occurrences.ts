import { type Day, type Month, dayIn, monthsFrom, monthsUntil } from "./calendar";
import { type Household, type PlannedItem, amountIn, firstMonth } from "./household";
import type { Cents } from "./money";
import { happensIn } from "./schedule";

export type Occurrence = {
  key: string;
  item: PlannedItem;
  month: Month;
  due: Day;
  cents: Cents;
  settledOn: Day | null;
};

type Direction = PlannedItem["direction"];
type Records = Household["records"];

export const occurrenceKey = ({ id }: PlannedItem, month: Month) => `${month}/${id}`;

export const isSkipped = ({ cents, settledOn }: Occurrence) => settledOn !== null && cents === 0;

export const isPending = ({ settledOn }: Occurrence) => settledOn === null;

export const isSettled = (occurrence: Occurrence) => !isPending(occurrence);

export const isLate = (occurrence: Occurrence, today: Day) => isPending(occurrence) && occurrence.due < today;

function occurrenceOf(item: PlannedItem, month: Month, records: Records): Occurrence {
  const key = occurrenceKey(item, month);
  const record = records[key];
  return {
    key,
    item,
    month,
    due: dayIn(month, item.dueDay),
    cents: record?.cents ?? amountIn(item.amounts, month),
    settledOn: record?.settledOn ?? null,
  };
}

export const expectedCents = (occurrence: Occurrence) =>
  isSkipped(occurrence) ? amountIn(occurrence.item.amounts, occurrence.month) : occurrence.cents;

export function latest({ items, records }: Household, { item: { id }, month }: Occurrence) {
  const item = items.find((each) => each.id === id);
  return item && occurrenceOf(item, month, records);
}

export const recordedOccurrences = (item: PlannedItem, records: Records) =>
  Object.keys(records)
    .map((key) => ({ key, month: key.slice(0, key.indexOf("/")) }))
    .filter(({ key, month }) => key === occurrenceKey(item, month))
    .map(({ month }) => occurrenceOf(item, month, records));

export const occurrencesIn = ({ items, records }: Household, month: Month) =>
  items
    .filter((item) => happensIn(item, month))
    .map((item) => occurrenceOf(item, month, records))
    .sort((a, b) => a.due.localeCompare(b.due) || a.item.name.localeCompare(b.item.name));

const towards = (household: Household, direction: Direction, month: Month) =>
  occurrencesIn(household, month).filter(({ item }) => item.direction === direction);

export const billsIn = (household: Household, month: Month) => towards(household, "out", month);

export const incomesIn = (household: Household, month: Month) => towards(household, "in", month);

export const chargedBillsIn = (household: Household, month: Month) =>
  billsIn(household, month).filter((bill) => !isSkipped(bill));

export const yearlyBillsFrom = (household: Household, month: Month) =>
  monthsFrom(month, 24)
    .flatMap((each) => chargedBillsIn(household, each))
    .filter(({ item }) => item.schedule.kind === "yearly")
    .filter(({ item }, index, all) => all.findIndex((each) => each.item.id === item.id) === index);

export const pendingIn = (household: Household, direction: Direction, month: Month) =>
  towards(household, direction, month).filter(isPending);

export const pendingBefore = (household: Household, direction: Direction, month: Month) =>
  monthsUntil(firstMonth(household), month).flatMap((each) => pendingIn(household, direction, each));
