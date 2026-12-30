import {
  type Day,
  type Month,
  addMonths,
  monthOf,
  monthsBetween,
  monthsFrom,
  weekOf,
  weeksPerMonth,
} from "./calendar";
import { type CategoryId, type Expense, type Goal, type Household, amountIn, isInvestment } from "./household";
import type { Cents } from "./money";
import { type Occurrence, billsIn, incomesIn, unpaidBillsBefore } from "./occurrences";

const sum = (entries: { cents: Cents }[]) =>
  entries.reduce((total, { cents }) => total + cents, 0);

const expensesIn = (household: Household, month: Month) =>
  household.expenses.filter(({ date }) => monthOf(date) === month);

export const savedInGoal = (goal: Goal) => sum(goal.contributions);

export function costOfLiving(household: Household, month: Month) {
  const activeBills = household.items.filter(
    ({ direction, startMonth, endMonth }) =>
      direction === "out" && startMonth <= month && (!endMonth || month <= endMonth),
  );
  const plannedFor = (kind: "monthly" | "yearly") =>
    activeBills
      .filter(({ schedule }) => schedule.kind === kind)
      .reduce((total, { amounts }) => total + amountIn(amounts, month), 0);
  const goals = household.goals
    .filter((goal) => !isInvestment(goal))
    .reduce((total, { monthly }) => total + amountIn(monthly, month), 0);
  const subtotal =
    goals +
    plannedFor("monthly") +
    amountIn(household.weekly, month) * weeksPerMonth +
    plannedFor("yearly") / 12;
  return Math.round(subtotal * (1 + household.marginPercent / 100));
}

export function goalTarget(household: Household, { target }: Goal, month: Month): Cents | null {
  switch (target.kind) {
    case "amount":
      return target.cents;
    case "reserve":
      return costOfLiving(household, month) * household.reserveMonths;
    case "open":
      return target.cents ?? null;
  }
}

function plannedForGoal(household: Household, goal: Goal, month: Month) {
  const monthly = amountIn(goal.monthly, month);
  const target = goalTarget(household, goal, month);
  if (target === null) return monthly;
  const savedBefore = sum(goal.contributions.filter(({ date }) => monthOf(date) < month));
  return Math.min(monthly, Math.max(0, target - savedBefore));
}

export function monthPlan(household: Household, month: Month) {
  const income = sum(incomesIn(household, month));
  const bills = sum(billsIn(household, month));
  const daily = amountIn(household.weekly, month) * weeksPerMonth;
  const goals = household.goals.reduce(
    (total, goal) => total + plannedForGoal(household, goal, month),
    0,
  );
  const needed = bills + daily + goals;
  const margin = Math.round((needed * household.marginPercent) / 100);
  return { income, bills, daily, goals, needed, margin };
}

export function monthResult(household: Household, month: Month) {
  const received = sum(incomesIn(household, month).filter(({ settledOn }) => settledOn));
  const paidBills = sum(billsIn(household, month).filter(({ settledOn }) => settledOn));
  const daily = sum(expensesIn(household, month));
  const contributed = sum(
    household.goals
      .flatMap(({ contributions }) => contributions)
      .filter(({ date }) => monthOf(date) === month),
  );
  const spent = paidBills + daily;
  const saved = received - spent;
  return { received, paidBills, daily, contributed, spent, saved, left: saved - contributed };
}

export function monthProgress(household: Household, month: Month) {
  const plan = monthPlan(household, month);
  const result = monthResult(household, month);
  const covered =
    result.paidBills +
    Math.min(result.daily, plan.daily) +
    Math.min(result.contributed, plan.goals);
  return { plan, covered, contributed: result.contributed };
}

export function weekSummary(household: Household, day: Day) {
  const { start, end } = weekOf(day);
  const allowance = amountIn(household.weekly, monthOf(day));
  const spent = sum(household.expenses.filter(({ date }) => date >= start && date <= end));
  return { allowance, left: allowance - spent, end };
}

export type CategorySpending = {
  category: CategoryId;
  cents: Cents;
  bills: Occurrence[];
  expenses: Expense[];
};

export function spendingByCategory(household: Household, month: Month): CategorySpending[] {
  const groups = new Map<CategoryId, CategorySpending>();
  const groupFor = (category: CategoryId) => {
    const group = groups.get(category) ?? { category, cents: 0, bills: [], expenses: [] };
    groups.set(category, group);
    return group;
  };
  for (const bill of billsIn(household, month).filter(({ settledOn }) => settledOn)) {
    const group = groupFor(bill.item.category);
    group.bills.push(bill);
    group.cents += bill.cents;
  }
  for (const expense of expensesIn(household, month)) {
    const group = groupFor(expense.category);
    group.expenses.push(expense);
    group.cents += expense.cents;
  }
  return [...groups.values()].sort((a, b) => b.cents - a.cents);
}

export type YearMonth = {
  month: Month;
  opening: Cents;
  overdue: Cents;
  income: Cents;
  needed: Cents;
  closing: Cents;
  outlook: "tight" | "attention" | "calm";
};

function outlookFor({ income, needed, margin }: ReturnType<typeof monthPlan>) {
  if (income < needed) return "tight";
  return income - needed < margin ? "attention" : "calm";
}

const yearLength = 13;

export function yearAhead(household: Household, currentMonth: Month): YearMonth[] {
  const start = monthOf(household.startedOn);
  let balance = monthsFrom(start, monthsBetween(start, currentMonth))
    .map((month) => monthResult(household, month))
    .reduce((total, { left }) => total + left, household.openingCents);
  return monthsFrom(currentMonth, yearLength).map((month) => {
    const plan = monthPlan(household, month);
    const opening = balance;
    const overdue = month === currentMonth ? sum(unpaidBillsBefore(household, month)) : 0;
    balance += plan.income - plan.needed - overdue;
    return {
      month,
      opening,
      overdue,
      income: plan.income,
      needed: plan.needed,
      closing: balance,
      outlook: outlookFor(plan),
    };
  });
}

export function savingsHistory(household: Household, lastMonth: Month, count: number) {
  const start = monthOf(household.startedOn);
  return monthsFrom(addMonths(lastMonth, 1 - count), count)
    .filter((month) => month >= start)
    .map((month) => ({ month, saved: monthResult(household, month).saved }));
}
