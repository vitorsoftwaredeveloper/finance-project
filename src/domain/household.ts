import { z } from "zod";
import { type Day, type Month, monthOf, notBeforeFirstDay } from "./calendar";
import { type Cents, maxCents } from "./money";

z.config({ jitless: true });

export const limits = {
  name: 80,
  note: 120,
  dueDay: 31,
  installments: 600,
  marginPercent: 100,
  reserveMonths: 24,
};

const day = z.iso.date();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const cents = z.int().min(0).max(maxCents);
const name = z.string().trim().min(1).max(limits.name);

const amountHistory = z.array(z.object({ from: month, cents })).min(1);

export const categoryIds = [
  "mercado",
  "casa",
  "transporte",
  "saude",
  "escola",
  "lazer",
  "presentes",
  "outros",
  "semana",
] as const;

const installmentNumber = z.int().min(1).max(limits.installments);

const schedule = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("monthly") }),
  z.object({ kind: z.literal("yearly"), monthNumber: z.int().min(1).max(12) }),
  z.object({ kind: z.literal("installments"), count: installmentNumber, first: installmentNumber.default(1) }),
  z.object({ kind: z.literal("once") }),
]);

const plannedItem = z.object({
  id: z.string().min(1),
  name,
  direction: z.enum(["in", "out"]),
  category: z.enum(categoryIds),
  dueDay: z.int().min(1).max(limits.dueDay),
  schedule,
  startMonth: month,
  endMonth: month.nullable(),
  amounts: amountHistory,
});

const occurrenceRecord = z.object({ cents: cents.nullable(), settledOn: day.nullable() });

const expense = z.object({
  id: z.string().min(1),
  date: day,
  cents,
  category: z.enum(categoryIds),
  note: z.string().max(limits.note),
});

const savingsEntries = z.array(z.object({ id: z.string().min(1), date: day, cents }));

const goal = z.object({
  id: z.string().min(1),
  name,
  target: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("amount"), cents }),
    z.object({ kind: z.literal("reserve") }),
    z.object({ kind: z.literal("open"), cents: cents.optional() }),
  ]),
  monthly: amountHistory,
  contributions: savingsEntries,
  withdrawals: savingsEntries.default([]),
  closed: z.boolean().default(false),
});

export const householdSchema = z.object({
  startedOn: day.transform(notBeforeFirstDay),
  openingCents: z.int().min(-maxCents).max(maxCents),
  marginPercent: z.int().min(0).max(limits.marginPercent),
  reserveMonths: z.int().min(1).max(limits.reserveMonths),
  weekly: amountHistory,
  items: z.array(plannedItem),
  records: z.record(z.string(), occurrenceRecord),
  expenses: z.array(expense),
  goals: z.array(goal),
  lastBackupOn: day.nullable(),
});

export type Household = z.infer<typeof householdSchema>;
export type PlannedItem = z.infer<typeof plannedItem>;
export type Schedule = z.infer<typeof schedule>;
export type Expense = z.infer<typeof expense>;
export type Goal = z.infer<typeof goal>;
export type CategoryId = (typeof categoryIds)[number];
type AmountHistory = z.infer<typeof amountHistory>;

export type Change = (household: Household) => Household;

export const firstMonth = ({ startedOn }: Household) => monthOf(startedOn);

export const newId = () => crypto.randomUUID();

export function amountIn(history: AmountHistory, month: Month): Cents {
  return (history.findLast((entry) => entry.from <= month) ?? history[0])?.cents ?? 0;
}

export function withAmountFrom(history: AmountHistory, month: Month, cents: Cents): AmountHistory {
  return [...history.filter((entry) => entry.from < month), { from: month, cents }];
}

export const newGoal = (name: string, target: Goal["target"], monthly: AmountHistory): Goal => ({
  id: newId(),
  name,
  target,
  monthly,
  contributions: [],
  withdrawals: [],
  closed: false,
});

export function newHousehold(startedOn: Day, weeklyCents: Cents): Household {
  const startMonth = monthOf(startedOn);
  return {
    startedOn,
    openingCents: 0,
    marginPercent: 20,
    reserveMonths: 3,
    weekly: [{ from: startMonth, cents: weeklyCents }],
    items: [],
    records: {},
    expenses: [],
    goals: [newGoal("Reserva de segurança", { kind: "reserve" }, [{ from: startMonth, cents: 0 }])],
    lastBackupOn: null,
  };
}

export const upsert = <T extends { id: string }>(list: T[], entry: T) =>
  list.some(({ id }) => id === entry.id)
    ? list.map((each) => (each.id === entry.id ? entry : each))
    : [...list, entry];

export const without = <T extends { id: string }>(list: T[], id: string) =>
  list.filter((entry) => entry.id !== id);

export const saveExpense =
  (expense: Expense): Change =>
  (household) => ({ ...household, expenses: upsert(household.expenses, expense) });

export const removeExpense =
  (id: string): Change =>
  (household) => ({ ...household, expenses: without(household.expenses, id) });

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
