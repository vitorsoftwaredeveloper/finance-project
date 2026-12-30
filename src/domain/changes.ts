import { type Day, type Month, addMonths, dayIn, monthOf } from "./calendar";
import {
  type CategoryId,
  type Expense,
  type Goal,
  type Household,
  type PlannedItem,
  type Schedule,
  amountIn,
  newId,
  withAmountFrom,
} from "./household";
import type { Cents } from "./money";
import { type Occurrence, isSkipped, occurrencesIn } from "./occurrences";

export type Change = (household: Household) => Household;

type ItemDraft = {
  name: string;
  direction: PlannedItem["direction"];
  category: CategoryId;
  dueDay: number;
  schedule: Schedule;
  startMonth: Month;
  cents: Cents;
};

const upsert = <T extends { id: string }>(list: T[], entry: T) =>
  list.some(({ id }) => id === entry.id)
    ? list.map((each) => (each.id === entry.id ? entry : each))
    : [...list, entry];

const without = <T extends { id: string }>(list: T[], id: string) =>
  list.filter((entry) => entry.id !== id);

export const addItem =
  ({ cents, ...draft }: ItemDraft): Change =>
  (household) => ({
    ...household,
    items: [
      ...household.items,
      {
        ...draft,
        id: newId(),
        endMonth: null,
        amounts: [{ from: draft.startMonth, cents }],
      },
    ],
  });

export type OccurrenceEdit = {
  name: string;
  category: CategoryId;
  dueDay: number;
  cents: Cents;
  scope: "thisMonth" | "fromNowOn";
};

type Records = Household["records"];

const recordKey = ({ id }: PlannedItem, month: Month) => `${month}/${id}`;

const recordsWithout = (records: Records, item: PlannedItem, drop: (month: Month, settled: boolean) => boolean) =>
  Object.fromEntries(
    Object.entries(records).filter(([key, { settledOn }]) => {
      const month = key.slice(0, 7);
      return key !== recordKey(item, month) || !drop(month, settledOn !== null);
    }),
  );

const settledOccurrences = (household: Household, item: PlannedItem) =>
  [...new Set(Object.keys(household.records).map((key) => key.slice(0, 7)))]
    .filter((month) => household.records[recordKey(item, month)]?.settledOn)
    .flatMap((month) => occurrencesIn({ ...household, items: [item] }, month));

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
      records: { ...household.records, [recordKey(single, month)]: { cents: null, settledOn } },
    };
  };

const keepAllAsSingles = (occurrences: Occurrence[], household: Household) =>
  occurrences
    .filter((occurrence) => !isSkipped(occurrence))
    .reduce((current, occurrence) => keepAsSingle(occurrence)(current), household);

export const editOccurrence =
  ({ item, key, month, cents: before, settledOn }: Occurrence, { cents, scope, ...details }: OccurrenceEdit): Change =>
  (household) => {
    const edited = { ...item, ...details };
    if (cents === before) return { ...household, items: upsert(household.items, edited) };
    if (scope === "thisMonth") {
      return {
        ...household,
        items: upsert(household.items, edited),
        records: { ...household.records, [key]: { cents, settledOn } },
      };
    }
    const records = recordsWithout(household.records, item, (each, settled) => each >= month && !settled);
    return {
      ...household,
      items: upsert(household.items, { ...edited, amounts: withAmountFrom(item.amounts, month, cents) }),
      records: settledOn ? { ...records, [key]: { cents, settledOn } } : records,
    };
  };

type Reschedule = Omit<OccurrenceEdit, "scope"> & {
  schedule: Schedule;
  startMonth: Month;
  validFrom: Month;
};

export const rescheduleItem =
  (occurrence: Occurrence, { cents, validFrom, ...details }: Reschedule): Change =>
  (household) => {
    const { item, month } = occurrence;
    const target = { ...item, ...details, endMonth: null };
    const happens = (each: Month) => occurrencesIn({ ...household, items: [target] }, each).length > 0;
    const keepsAmounts =
      cents === occurrence.cents && item.schedule.kind === details.schedule.kind && happens(month);
    const paid = settledOccurrences(household, item).map((each) => ({
      ...each,
      cents: each.month === month ? cents : each.cents,
      item: target,
    }));
    const rescheduled = keepsAmounts ? target : { ...target, amounts: withAmountFrom(item.amounts, validFrom, cents) };
    const next = {
      ...household,
      items: upsert(household.items, rescheduled),
      records: {
        ...recordsWithout(household.records, item, (each, settled) => settled || !keepsAmounts || !happens(each)),
        ...Object.fromEntries(
          paid.filter((each) => happens(each.month)).map((each) => [each.key, { cents: each.cents, settledOn: each.settledOn }]),
        ),
      },
    };
    return keepAllAsSingles(paid.filter((each) => !happens(each.month)), next);
  };

export const settle =
  ({ item, key, month, cents }: Occurrence, settledOn: Day | null): Change =>
  (household) => ({
    ...household,
    records: {
      ...household.records,
      [key]: { cents: settledOn || (cents > 0 && cents !== amountIn(item.amounts, month)) ? cents : null, settledOn },
    },
  });

export const skip =
  ({ key }: Occurrence, date: Day): Change =>
  (household) => ({ ...household, records: { ...household.records, [key]: { cents: 0, settledOn: date } } });

export const removeFrom =
  ({ item, month }: Occurrence): Change =>
  (household) => {
    const repeats = item.schedule.kind !== "once";
    const paidFromHere = settledOccurrences(household, item).filter((each) => repeats && each.month >= month);
    const endMonth = addMonths(month, -1);
    const next = {
      ...household,
      items:
        endMonth >= item.startMonth
          ? upsert(household.items, { ...item, endMonth })
          : without(household.items, item.id),
      records: recordsWithout(household.records, item, (each) => each >= month),
    };
    return keepAllAsSingles(paidFromHere, next);
  };

export const saveExpense =
  (expense: Expense): Change =>
  (household) => ({ ...household, expenses: upsert(household.expenses, expense) });

export const removeExpense =
  (id: string): Change =>
  (household) => ({ ...household, expenses: without(household.expenses, id) });

export const saveGoal =
  (goal: Goal): Change =>
  (household) => ({ ...household, goals: upsert(household.goals, goal) });

export const saveGoalStartedWith =
  (goal: Goal, cents: Cents): Change =>
  (household) => {
    const monthBefore = addMonths(monthOf(household.startedOn), -1);
    return contribute(goal, dayIn(monthBefore, 31), cents)(household);
  };

export const withdraw = (goal: Goal, date: Day, cents: Cents): Change =>
  saveGoal({ ...goal, withdrawals: [...(goal.withdrawals ?? []), { id: newId(), date, cents }] });

export const removeGoal =
  (goal: Goal, date: Day): Change =>
  (household) => {
    const startMonth = monthOf(household.startedOn);
    const total = (entries: { cents: Cents }[]) => entries.reduce((sum, { cents }) => sum + cents, 0);
    const takenFromMonths = total(goal.contributions.filter((each) => monthOf(each.date) >= startMonth));
    const withdrawn = total(goal.withdrawals ?? []);
    if (takenFromMonths === 0 && withdrawn === 0) {
      return { ...household, goals: without(household.goals, goal.id) };
    }
    const returned = Math.min(takenFromMonths, total(goal.contributions) - withdrawn);
    const closed = { ...goal, closed: true };
    return (returned > 0 ? withdraw(closed, date, returned) : saveGoal(closed))(household);
  };

export const contribute = (goal: Goal, date: Day, cents: Cents): Change =>
  saveGoal({ ...goal, contributions: [...goal.contributions, { id: newId(), date, cents }] });

export const setWeekly =
  (month: Month, cents: Cents): Change =>
  (household) => ({ ...household, weekly: withAmountFrom(household.weekly, month, cents) });

export const setPreferences =
  (
    preferences: Partial<
      Pick<Household, "openingCents" | "marginPercent" | "reserveMonths" | "lastBackupOn">
    >,
  ): Change =>
  (household) => ({ ...household, ...preferences });
