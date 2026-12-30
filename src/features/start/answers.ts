import { z } from "zod";
import { categoryIds, newId } from "../../domain/household";
import { maxCents } from "../../domain/money";

const amount = z.int().min(0).max(maxCents).nullable();
const repetition = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("monthly") }),
  z.object({ kind: z.literal("yearly"), monthNumber: z.int().min(1).max(12) }),
]);

const draftBill = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(categoryIds),
  selected: z.boolean(),
  custom: z.boolean(),
  cents: amount,
  dueDay: z.string(),
  repetition,
});

export const answersSchema = z.object({
  income: amount,
  incomeDay: z.string(),
  monthlyBills: z.array(draftBill),
  weekly: amount,
  yearlyBills: z.array(draftBill),
  goalName: z.string(),
  goalTarget: amount,
  goalMonthly: amount,
});

export type DraftBill = z.infer<typeof draftBill>;
export type Answers = z.infer<typeof answersSchema>;

const monthly: DraftBill["repetition"] = { kind: "monthly" };
const yearly = (monthNumber: number): DraftBill["repetition"] => ({ kind: "yearly", monthNumber });

const suggestion = (name: string, category: DraftBill["category"], repetition: DraftBill["repetition"]): DraftBill => ({
  id: newId(),
  name,
  category,
  repetition,
  custom: false,
  selected: false,
  cents: null,
  dueDay: "10",
});

const customBill = (repetition: DraftBill["repetition"]): DraftBill => ({
  ...suggestion("", "outros", repetition),
  custom: true,
  selected: true,
});

export const customMonthlyBill = () => customBill(monthly);
export const customYearlyBill = () => customBill(yearly(1));

export const emptyAnswers = (): Answers => ({
  income: null,
  incomeDay: "5",
  monthlyBills: [
    suggestion("Aluguel", "casa", monthly),
    suggestion("Luz", "casa", monthly),
    suggestion("Água", "casa", monthly),
    suggestion("Internet", "casa", monthly),
    suggestion("Escola", "escola", monthly),
  ],
  weekly: null,
  yearlyBills: [
    suggestion("IPVA", "transporte", yearly(1)),
    suggestion("Material escolar", "escola", yearly(1)),
    suggestion("Seguro", "transporte", yearly(1)),
    suggestion("Natal", "presentes", yearly(12)),
  ],
  goalName: "",
  goalTarget: null,
  goalMonthly: null,
});
