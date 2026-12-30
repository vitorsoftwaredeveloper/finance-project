import { type Day, type Month, addMonths, earlierMonth, monthsUntil } from "./calendar";
import {
  type CategoryId,
  type Change,
  type Household,
  type PlannedItem,
  amountIn,
  newId,
  upsert,
  withAmountFrom,
  without,
} from "./household";
import type { Cents } from "./money";
import { type Occurrence, isPending, isSettled, isSkipped, expectedCents, latest, occurrenceKey, occurrencesIn, recordedOccurrences } from "./occurrences";
import { type Repetition, happensIn, planChanged, planNew, repeats } from "./schedule";

type ItemDetails = { name: string; category: CategoryId; dueDay: number; cents: Cents };

type NewItem = ItemDetails & {
  direction: PlannedItem["direction"];
  repetition: Repetition;
  month: Month;
  currentMonth: Month;
};

export const addItem =
  ({ cents, repetition, month, currentMonth, ...details }: NewItem): Change =>
  (household) => {
    const plan = planNew(repetition, month, currentMonth);
    const item = { ...details, ...plan, id: newId(), endMonth: null, amounts: [{ from: plan.startMonth, cents }] };
    return { ...household, items: [...household.items, item] };
  };

const recordsWithout = (records: Household["records"], item: PlannedItem, drop: (occurrence: Occurrence) => boolean) => {
  const dropped = new Set(recordedOccurrences(item, records).filter(drop).map(({ key }) => key));
  return Object.fromEntries(Object.entries(records).filter(([key]) => !dropped.has(key)));
};

const settledOccurrences = ({ records }: Household, item: PlannedItem) =>
  recordedOccurrences(item, records).filter((each) => isSettled(each) && happensIn(item, each.month));

const keepAsSingle =
  ({ item, month, cents, settledOn }: Occurrence): Change =>
  (household) => {
    const single: PlannedItem = {
      ...item,
      id: newId(),
      schedule: { kind: "once" },
      startMonth: month,
      endMonth: null,
      amounts: [{ from: month, cents }],
    };
    return {
      ...household,
      items: [...household.items, single],
      records: { ...household.records, [occurrenceKey(single, month)]: { cents: null, settledOn } },
    };
  };

const keepAllAsSingles = (occurrences: Occurrence[], household: Household) =>
  occurrences
    .filter((occurrence) => !isSkipped(occurrence))
    .reduce((current, occurrence) => keepAsSingle(occurrence)(current), household);

const centsChosen = (typed: Cents, shown: Occurrence, current: Occurrence) =>
  typed === expectedCents(shown) ? expectedCents(current) : typed;

export type OccurrenceEdit = ItemDetails & { scope: "thisMonth" | "fromNowOn" };

export const editOccurrence =
  (shown: Occurrence, { cents: typed, scope, ...details }: OccurrenceEdit): Change =>
  (household) => {
    const occurrence = latest(household, shown);
    if (!occurrence) return household;
    const cents = centsChosen(typed, shown, occurrence);
    const { item, key, month, settledOn } = occurrence;
    const skipped = isSkipped(occurrence);
    const edited = { ...item, ...details };
    if (cents === expectedCents(occurrence)) return { ...household, items: upsert(household.items, edited) };
    if (scope === "thisMonth" && !skipped) {
      return {
        ...household,
        items: upsert(household.items, edited),
        records: { ...household.records, [key]: { cents, settledOn } },
      };
    }
    const records = recordsWithout(household.records, item, (each) => each.month >= month && isPending(each));
    return {
      ...household,
      items: upsert(household.items, { ...edited, amounts: withAmountFrom(item.amounts, month, cents) }),
      records: settledOn ? { ...records, [key]: { cents: skipped ? 0 : cents, settledOn } } : records,
    };
  };

type Reschedule = ItemDetails & { repetition: Repetition; currentMonth: Month };

export const rescheduleItem =
  (shown: Occurrence, { cents: typed, repetition, currentMonth, ...details }: Reschedule): Change =>
  (household) => {
    const occurrence = latest(household, shown);
    if (!occurrence) return household;
    const cents = centsChosen(typed, shown, occurrence);
    const { item, month } = occurrence;
    const { plan, startsOver } = planChanged(item, repetition, month, currentMonth);
    const target = { ...item, ...details, ...plan, endMonth: null };
    const happens = (each: { month: Month }) => happensIn(target, each.month);
    const keepsAmounts =
      cents === expectedCents(occurrence) && item.schedule.kind === repetition.kind && happens(occurrence);
    const paid = settledOccurrences(household, item).map((each) => ({
      ...each,
      cents: each.month === month && !isSkipped(each) ? cents : each.cents,
      item: target,
    }));
    const rescheduled = keepsAmounts
      ? target
      : { ...target, amounts: withAmountFrom(item.amounts, earlierMonth(month, currentMonth), cents) };
    const next = {
      ...household,
      items: upsert(household.items, rescheduled),
      records: {
        ...recordsWithout(household.records, item, (each) => isSettled(each) || !keepsAmounts || !happens(each)),
        ...Object.fromEntries(
          paid.filter(happens).map(({ key, cents, settledOn }) => [key, { cents, settledOn }]),
        ),
      },
    };
    const late = startsOver
      ? monthsUntil(item.startMonth, earlierMonth(plan.startMonth, currentMonth))
          .flatMap((each) => occurrencesIn(household, each))
          .filter((each) => each.item.id === item.id && isPending(each))
          .map((each) => ({ ...each, item: target }))
      : [];
    return keepAllAsSingles([...late, ...paid.filter((each) => !happens(each))], next);
  };

export const settle =
  (shown: Occurrence, settledOn: Day | null): Change =>
  (household) => {
    const occurrence = latest(household, shown);
    if (!occurrence) return household;
    const { item, key, month, cents } = occurrence;
    const isUsual = isSkipped(occurrence) || cents === amountIn(item.amounts, month);
    const record = { cents: settledOn === null && isUsual ? null : cents, settledOn };
    return { ...household, records: { ...household.records, [key]: record } };
  };

export const skip =
  ({ key }: Occurrence, date: Day): Change =>
  (household) => ({ ...household, records: { ...household.records, [key]: { cents: 0, settledOn: date } } });

export const removeFrom =
  (shown: Occurrence): Change =>
  (household) => {
    const occurrence = latest(household, shown);
    if (!occurrence) return household;
    const { item, month } = occurrence;
    const isFromHere = (each: Occurrence) => each.month >= month;
    const paidFromHere = repeats(item) ? settledOccurrences(household, item).filter(isFromHere) : [];
    const endMonth = addMonths(month, -1);
    const next = {
      ...household,
      items:
        endMonth >= item.startMonth
          ? upsert(household.items, { ...item, endMonth })
          : without(household.items, item.id),
      records: recordsWithout(household.records, item, isFromHere),
    };
    return keepAllAsSingles(paidFromHere, next);
  };
