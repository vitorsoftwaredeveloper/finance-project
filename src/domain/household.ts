import { z } from "zod";
import { type Day, type Month, monthOf, notBeforeFirstDay } from "./calendar";
import { type Cents, maxCents } from "./money";

z.config({ jitless: true });

const day = z.iso.date();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const cents = z.int().min(0).max(maxCents);
const name = z.string().trim().min(1).max(80);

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

const schedule = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("monthly") }),
  z.object({ kind: z.literal("yearly"), monthNumber: z.int().min(1).max(12) }),
  z.object({ kind: z.literal("installments"), count: z.int().min(1).max(600), first: z.int().min(1).max(600).optional() }),
  z.object({ kind: z.literal("once") }),
]);

const plannedItem = z.object({
  id: z.string().min(1),
  name,
  direction: z.enum(["in", "out"]),
  category: z.enum(categoryIds),
  dueDay: z.int().min(1).max(31),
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
  note: z.string().max(120),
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
  withdrawals: savingsEntries.optional(),
  closed: z.boolean().optional(),
});

export const householdSchema = z.object({
  startedOn: day.transform(notBeforeFirstDay),
  openingCents: z.int().min(-maxCents).max(maxCents),
  marginPercent: z.int().min(0).max(100),
  reserveMonths: z.int().min(1).max(24),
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
export type AmountHistory = z.infer<typeof amountHistory>;

export const isInvestment = ({ target }: Goal) => target.kind !== "amount";

export const openGoals = ({ goals }: Household) => goals.filter(({ closed }) => !closed);

export const newId = () => crypto.randomUUID();

export function amountIn(history: AmountHistory, month: Month): Cents {
  return (history.findLast((entry) => entry.from <= month) ?? history[0])?.cents ?? 0;
}

export function withAmountFrom(history: AmountHistory, month: Month, cents: Cents): AmountHistory {
  return [...history.filter((entry) => entry.from < month), { from: month, cents }];
}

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
    goals: [
      {
        id: newId(),
        name: "Reserva de segurança",
        target: { kind: "reserve" },
        monthly: [{ from: startMonth, cents: 0 }],
        contributions: [],
      },
    ],
    lastBackupOn: null,
  };
}
