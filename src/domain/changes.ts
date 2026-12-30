import { type Day, type Month, addMonths } from "./calendar";
import {
  type CategoryId,
  type Expense,
  type Goal,
  type Household,
  type PlannedItem,
  type Schedule,
  newId,
  withAmountFrom,
} from "./household";
import type { Cents } from "./money";
import type { Occurrence } from "./occurrences";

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

export const editOccurrence =
  (occurrence: Occurrence, { cents, scope, ...details }: OccurrenceEdit): Change =>
  (household) => {
    const { item, key, month, settledOn } = occurrence;
    const amounts =
      scope === "fromNowOn" ? withAmountFrom(item.amounts, month, cents) : item.amounts;
    return {
      ...household,
      items: upsert(household.items, { ...item, ...details, amounts }),
      records: { ...household.records, [key]: { cents, settledOn } },
    };
  };

type Reschedule = Omit<OccurrenceEdit, "scope"> & {
  schedule: Schedule;
  startMonth: Month;
  validFrom: Month;
};

export const rescheduleItem =
  ({ item, key, settledOn }: Occurrence, { cents, validFrom, ...details }: Reschedule): Change =>
  (household) => ({
    ...household,
    items: upsert(household.items, {
      ...item,
      ...details,
      amounts: withAmountFrom(item.amounts, validFrom, cents),
    }),
    records: { ...household.records, [key]: { cents: null, settledOn } },
  });

export const settle =
  ({ key, cents }: Occurrence, settledOn: Day | null): Change =>
  (household) => ({
    ...household,
    records: { ...household.records, [key]: { cents, settledOn } },
  });

export const removeFrom =
  ({ item, month, settledOn }: Occurrence): Change =>
  (household) => {
    const endMonth = settledOn ? month : addMonths(month, -1);
    if (endMonth >= item.startMonth) {
      return { ...household, items: upsert(household.items, { ...item, endMonth }) };
    }
    return {
      ...household,
      items: without(household.items, item.id),
      records: Object.fromEntries(
        Object.entries(household.records).filter(([key]) => !key.endsWith(`/${item.id}`)),
      ),
    };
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

export const removeGoal =
  (id: string): Change =>
  (household) => ({ ...household, goals: without(household.goals, id) });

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
