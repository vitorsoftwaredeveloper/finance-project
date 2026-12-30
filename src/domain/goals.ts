import { type Day, type Month, addMonths, dayIn, monthOf } from "./calendar";
import { type Change, type Goal, type Household, firstMonth, newId, upsert, withAmountFrom, without } from "./household";
import { type Cents, totalCents } from "./money";

export const isInvestment = ({ target }: Goal) => target.kind !== "amount";

export const openGoals = ({ goals }: Household) => goals.filter(({ closed }) => !closed);

export const withdrawnFromGoal = ({ withdrawals }: Goal) => totalCents(withdrawals);

export const savedInGoal = (goal: Goal) => totalCents(goal.contributions) - withdrawnFromGoal(goal);

export const goalProgress = (goal: Goal) =>
  isInvestment(goal) ? savedInGoal(goal) : totalCents(goal.contributions);

const entriesIn = (entries: Goal["contributions"], month: Month) =>
  entries.filter(({ date }) => monthOf(date) === month);

export const goalProgressBefore = (goal: Goal, month: Month) =>
  goalProgress({
    ...goal,
    contributions: goal.contributions.filter(({ date }) => monthOf(date) < month),
    withdrawals: goal.withdrawals.filter(({ date }) => monthOf(date) < month),
  });

export const contributedIn = (goals: Goal[], month: Month) =>
  totalCents(goals.flatMap(({ contributions }) => entriesIn(contributions, month)));

export const withdrawnIn = (goals: Goal[], month: Month) =>
  totalCents(goals.flatMap(({ withdrawals }) => entriesIn(withdrawals, month)));

export const saveGoal =
  (goal: Goal): Change =>
  (household) => ({ ...household, goals: upsert(household.goals, goal) });

const updateGoal =
  (id: string, update: (goal: Goal) => Goal): Change =>
  (household) => ({ ...household, goals: household.goals.map((goal) => (goal.id === id ? update(goal) : goal)) });

type GoalEdit = Pick<Goal, "name" | "target"> & { monthlyCents: Cents; month: Month; removedIds: readonly string[] };

export const editGoal = (id: string, { name, target, monthlyCents, month, removedIds }: GoalEdit): Change =>
  updateGoal(id, (goal) => {
    const kept = (entries: Goal["contributions"]) => entries.filter((entry) => !removedIds.includes(entry.id));
    return {
      ...goal,
      name,
      target,
      monthly: withAmountFrom(goal.monthly, month, monthlyCents),
      contributions: kept(goal.contributions),
      withdrawals: kept(goal.withdrawals),
    };
  });

const withContribution = (goal: Goal, date: Day, cents: Cents): Goal => ({
  ...goal,
  contributions: [...goal.contributions, { id: newId(), date, cents }],
});

const withWithdrawal = (goal: Goal, date: Day, cents: Cents): Goal => ({
  ...goal,
  withdrawals: [...goal.withdrawals, { id: newId(), date, cents }],
});

export const contribute = (goalId: string, date: Day, cents: Cents): Change =>
  updateGoal(goalId, (goal) => withContribution(goal, date, cents));

export const withdraw = (goalId: string, date: Day, cents: Cents): Change =>
  updateGoal(goalId, (goal) => withWithdrawal(goal, date, cents));

export const startGoalWith =
  (goalId: string, cents: Cents): Change =>
  (household) =>
    contribute(goalId, dayIn(addMonths(firstMonth(household), -1), 31), cents)(household);

export const removeGoal =
  (goalId: string, date: Day): Change =>
  (household) => {
    const takenFromMonths = (goal: Goal) =>
      totalCents(goal.contributions.filter((each) => monthOf(each.date) >= firstMonth(household)));
    const close = (goal: Goal): Goal => {
      const returned = Math.min(takenFromMonths(goal), savedInGoal(goal));
      return { ...(returned > 0 ? withWithdrawal(goal, date, returned) : goal), closed: true };
    };
    const neverMovedMoney = household.goals.some(
      (goal) => goal.id === goalId && takenFromMonths(goal) === 0 && withdrawnFromGoal(goal) === 0,
    );
    return neverMovedMoney
      ? { ...household, goals: without(household.goals, goalId) }
      : updateGoal(goalId, close)(household);
  };
