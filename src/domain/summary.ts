import {
  type Day,
  type Month,
  addMonths,
  laterMonth,
  monthOf,
  monthsFrom,
  monthsUntil,
  weekOf,
  weeksPerMonth,
} from "./calendar";
import { contributedIn, goalProgressBefore, isInvestment, openGoals, withdrawnIn } from "./goals";
import { type CategoryId, type Expense, type Goal, type Household, amountIn, firstMonth } from "./household";
import { type Cents, totalCents } from "./money";
import { type Occurrence, billsIn, chargedBillsIn, incomesIn, isSettled, pendingBefore } from "./occurrences";
import { isActiveIn } from "./schedule";

const expensesIn = (household: Household, month: Month) =>
  household.expenses.filter(({ date }) => monthOf(date) === month);

export const dailyAllowance = (household: Household, month: Month) =>
  amountIn(household.weekly, month) * weeksPerMonth;

export function costOfLiving(household: Household, month: Month, currentMonth: Month) {
  const activeBills = household.items.filter((item) => item.direction === "out" && isActiveIn(item, month));
  const plannedFor = (kind: "monthly" | "yearly") =>
    activeBills
      .filter(({ schedule }) => schedule.kind === kind)
      .reduce((total, { amounts }) => total + amountIn(amounts, month), 0);
  const goals = openGoals(household)
    .filter((goal) => !isInvestment(goal))
    .reduce((total, goal) => total + plannedForGoal(household, goal, month, currentMonth), 0);
  const subtotal =
    goals +
    plannedFor("monthly") +
    dailyAllowance(household, month) +
    plannedFor("yearly") / 12;
  return Math.round(subtotal * (1 + household.marginPercent / 100));
}

export const reserveTarget = (household: Household, month: Month, currentMonth: Month) =>
  costOfLiving(household, month, currentMonth) * household.reserveMonths;

export function goalTarget(household: Household, { target }: Goal, month: Month, currentMonth: Month): Cents | null {
  switch (target.kind) {
    case "amount":
      return target.cents;
    case "reserve":
      return reserveTarget(household, month, currentMonth);
    case "open":
      return target.cents ?? null;
  }
}

function plannedForGoal(household: Household, goal: Goal, month: Month, currentMonth: Month) {
  const plannedWith = (progress: Cents, each: Month) => {
    const monthly = amountIn(goal.monthly, each);
    const target = goalTarget(household, goal, each, currentMonth);
    return target === null ? monthly : Math.min(monthly, Math.max(0, target - progress));
  };
  if (month <= currentMonth) return plannedWith(goalProgressBefore(goal, month), month);
  const stillToSave = Math.max(
    0,
    plannedWith(goalProgressBefore(goal, currentMonth), currentMonth) - contributedIn([goal], currentMonth),
  );
  const nextMonth = addMonths(currentMonth, 1);
  const expected = monthsUntil(nextMonth, month).reduce(
    (progress, each) => progress + plannedWith(progress, each),
    goalProgressBefore(goal, nextMonth) + stillToSave,
  );
  return plannedWith(expected, month);
}

export function monthPlan(household: Household, month: Month, currentMonth: Month) {
  const income = totalCents(incomesIn(household, month));
  const bills = totalCents(billsIn(household, month));
  const daily = dailyAllowance(household, month);
  const goals = openGoals(household).reduce(
    (total, goal) => total + plannedForGoal(household, goal, month, currentMonth),
    0,
  );
  const needed = bills + daily + goals;
  const margin = Math.round((needed * household.marginPercent) / 100);
  return { income, bills, daily, goals, needed, margin };
}

export function monthResult(household: Household, month: Month) {
  const received = totalCents(incomesIn(household, month).filter(isSettled));
  const paidBills = totalCents(billsIn(household, month).filter(isSettled));
  const daily = totalCents(expensesIn(household, month));
  const contributed = contributedIn(household.goals, month);
  const withdrawn = withdrawnIn(household.goals, month);
  const spent = paidBills + daily;
  const saved = received - spent;
  return { received, paidBills, daily, contributed, withdrawn, spent, saved, left: saved - contributed + withdrawn };
}

export function monthProgress(household: Household, month: Month) {
  const plan = monthPlan(household, month, month);
  const result = monthResult(household, month);
  const contributed = contributedIn(openGoals(household), month);
  const covered =
    result.paidBills +
    Math.min(result.daily, plan.daily) +
    Math.min(contributed, plan.goals);
  return { plan, covered, contributed };
}

export function weekSummary(household: Household, day: Day) {
  const { start, end } = weekOf(day);
  const allowance = amountIn(household.weekly, monthOf(day));
  const spent = totalCents(household.expenses.filter(({ date }) => date >= start && date <= end));
  return { allowance, left: allowance - spent, end };
}

type CategorySpending = {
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
  for (const bill of chargedBillsIn(household, month).filter(isSettled)) {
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
  pendingIncome: Cents;
  beyondPlan: Cents;
  withdrawn: Cents;
  income: Cents;
  needed: Cents;
  result: Cents;
  closing: Cents;
  outlook: "tight" | "attention" | "calm";
};

function outlookFor(result: Cents, margin: Cents) {
  if (result < 0) return "tight";
  return result < margin ? "attention" : "calm";
}

const yearLength = 13;

function alreadyHappened(household: Household, month: Month) {
  const plan = monthPlan(household, month, month);
  const { daily, contributed, withdrawn } = monthResult(household, month);
  return {
    overdue: totalCents(pendingBefore(household, "out", month)),
    pendingIncome: totalCents(pendingBefore(household, "in", month)),
    beyondPlan: Math.max(0, daily - plan.daily) + Math.max(0, contributed - plan.goals),
    withdrawn,
  };
}

const nothingYet = { overdue: 0, pendingIncome: 0, beyondPlan: 0, withdrawn: 0 };

export function yearAhead(household: Household, currentMonth: Month): YearMonth[] {
  let balance = monthsUntil(firstMonth(household), currentMonth)
    .map((month) => monthResult(household, month))
    .reduce((total, { left }) => total + left, household.openingCents);
  return monthsFrom(currentMonth, yearLength).map((month) => {
    const plan = monthPlan(household, month, currentMonth);
    const opening = balance;
    const actual = month === currentMonth ? alreadyHappened(household, month) : nothingYet;
    const result = plan.income - plan.needed - actual.beyondPlan + actual.withdrawn;
    balance += result - actual.overdue + actual.pendingIncome;
    return {
      month,
      opening,
      ...actual,
      income: plan.income,
      needed: plan.needed,
      result,
      closing: balance,
      outlook: outlookFor(result, plan.margin),
    };
  });
}

export function savingsHistory(household: Household, lastMonth: Month, count: number) {
  const start = laterMonth(addMonths(lastMonth, 1 - count), firstMonth(household));
  return monthsUntil(start, addMonths(lastMonth, 1)).map((month) => ({
    month,
    saved: monthResult(household, month).saved,
  }));
}
