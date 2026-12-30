import { type Day, type Month, addMonths, dayIn, monthOf } from "./calendar";
import { type Change, type Goal, type Household, firstMonth, newId, upsert, without } from "./household";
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

export const contribute = (goal: Goal, date: Day, cents: Cents): Change =>
  saveGoal({ ...goal, contributions: [...goal.contributions, { id: newId(), date, cents }] });

export const withdraw = (goal: Goal, date: Day, cents: Cents): Change =>
  saveGoal({ ...goal, withdrawals: [...goal.withdrawals, { id: newId(), date, cents }] });

export const saveGoalStartedWith =
  (goal: Goal, cents: Cents): Change =>
  (household) =>
    contribute(goal, dayIn(addMonths(firstMonth(household), -1), 31), cents)(household);

export const removeGoal =
  (goal: Goal, date: Day): Change =>
  (household) => {
    const takenFromMonths = totalCents(
      goal.contributions.filter((each) => monthOf(each.date) >= firstMonth(household)),
    );
    if (takenFromMonths === 0 && withdrawnFromGoal(goal) === 0) {
      return { ...household, goals: without(household.goals, goal.id) };
    }
    const returned = Math.min(takenFromMonths, savedInGoal(goal));
    const closed = { ...goal, closed: true };
    return (returned > 0 ? withdraw(closed, date, returned) : saveGoal(closed))(household);
  };
