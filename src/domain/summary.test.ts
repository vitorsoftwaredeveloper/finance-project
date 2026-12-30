import { describe, expect, it } from "vitest";
import { contribute, editGoal, goalProgress, openGoals, removeGoal, saveGoal, savedInGoal, startGoalWith, withdraw } from "./goals";
import { type CategoryId, type Goal, type Household, newGoal, newHousehold, saveExpense } from "./household";
import { addItem, editOccurrence, removeFrom, rescheduleItem, settle, skip } from "./itemChanges";
import { billsIn, incomesIn, occurrencesIn, pendingBefore, yearlyBillsFrom } from "./occurrences";
import { type Repetition, installmentIn } from "./schedule";
import {
  costOfLiving,
  goalTarget,
  monthPlan,
  monthProgress,
  monthResult,
  savingsHistory,
  spendingByCategory,
  weekSummary,
  yearAhead,
} from "./summary";

const january = "2027-01";

const item = (
  name: string,
  reais: number,
  dueDay: number,
  repetition: Repetition = { kind: "monthly" },
  { startMonth = january, ...overrides }: { direction?: "in" | "out"; startMonth?: string; category?: CategoryId } = {},
) =>
  addItem({
    name,
    cents: reais * 100,
    dueDay,
    repetition,
    direction: "out",
    month: startMonth,
    currentMonth: startMonth,
    category: "casa",
    ...overrides,
  });

const spend = (reais: number, date: string, category: CategoryId = "mercado") =>
  saveExpense({ id: `${date}-${category}-${reais}`, date, cents: reais * 100, category, note: "" });

const build = (...changes: ((household: Household) => Household)[]) =>
  changes.reduce((household, apply) => apply(household), newHousehold("2027-01-02", 45_000));

const named = (household: Household, month: string, name: string) => {
  const found = occurrencesIn(household, month).find((each) => each.item.name === name);
  if (!found) throw new Error(`${name} not found in ${month}`);
  return found;
};

const pay = (name: string, month = january) => (household: Household) =>
  settle(named(household, month, name), `${month}-05`)(household);

const saveGoalStartedWith = (goal: Goal, cents: number) => (household: Household) =>
  startGoalWith(goal.id, cents)(saveGoal(goal)(household));

const trip = saveGoal({
  ...newGoal("Viagem", { kind: "amount", cents: 300_000 }, [{ from: january, cents: 50_000 }]),
  id: "viagem",
});

const family = () =>
  build(
    item("Salário", 7200, 5, undefined, { direction: "in" }),
    item("Aluguel", 1800, 5),
    item("Luz", 180, 15),
    item("Água", 90, 10),
    item("Internet", 120, 5),
    item("Escola", 650, 15, undefined, { category: "escola" }),
    item("Geladeira", 250, 18, { kind: "installments", count: 10, current: 1 }, { startMonth: "2026-10" }),
    item("Material escolar", 400, 20, { kind: "yearly", monthNumber: 1 }),
    item("IPVA", 1650, 10, { kind: "yearly", monthNumber: 3 }),
    item("Seguro", 560, 12, { kind: "yearly", monthNumber: 3 }),
    trip,
    pay("Aluguel"),
    pay("Internet"),
    spend(430, "2027-01-05"),
    spend(265, "2027-01-11"),
  );

describe("month", () => {
  it("adds bills, four weeks and goals into what the month needs", () => {
    expect(monthPlan(family(), january, january)).toMatchObject({
      income: 720_000,
      bills: 349_000,
      daily: 180_000,
      goals: 50_000,
      needed: 579_000,
      margin: 115_800,
    });
  });

  it("counts only paid and spent money as progress", () => {
    expect(monthProgress(family(), january)).toMatchObject({ plan: { needed: 579_000 }, covered: 261_500 });
  });

  it("does not let overspending cover unpaid bills", () => {
    const household = build(item("Aluguel", 1000, 5), spend(5000, "2027-01-05"));
    expect(monthProgress(household, january)).toMatchObject({ plan: { needed: 280_000 }, covered: 180_000 });
  });

  it("treats goal contributions as savings, not spending", () => {
    const household = family();
    const goal = household.goals.find(({ id }) => id === "viagem");
    if (!goal) throw new Error("goal missing");
    const saved = contribute(goal.id, "2027-01-20", 50_000)(pay("Salário")(household));
    expect(monthResult(saved, january)).toMatchObject({ spent: 261_500, saved: 458_500, left: 408_500 });
  });

  it("stops asking for a goal that is already complete", () => {
    const household = family();
    const goal = household.goals.find(({ id }) => id === "viagem");
    if (!goal) throw new Error("goal missing");
    const complete = contribute(goal.id, "2027-01-20", 300_000)(household);
    expect(monthPlan(complete, "2027-02", "2027-02").goals).toBe(0);
  });

  it("stays at zero when nothing is recorded", () => {
    const household = newHousehold("2027-01-02", 0);
    expect(monthPlan(household, january, january)).toMatchObject({ income: 0, needed: 0, margin: 0 });
    expect(costOfLiving(household, january, january)).toBe(0);
    expect(spendingByCategory(household, january)).toEqual([]);
    expect(yearAhead(household, january).every(({ closing }) => closing === 0)).toBe(true);
  });
});

describe("weeks", () => {
  it("measures the allowance inside the current block", () => {
    expect(weekSummary(family(), "2027-01-12")).toEqual({
      allowance: 45_000,
      left: 18_500,
      end: "2027-01-15",
    });
  });

  it("does not carry leftovers to the next block", () => {
    expect(weekSummary(family(), "2027-01-16").left).toBe(45_000);
  });

  it("goes negative when the week is exceeded", () => {
    expect(weekSummary(build(spend(500, "2027-01-01")), "2027-01-08").left).toBe(-5_000);
  });

  it("ends the last block with the month, in short and long months", () => {
    expect(weekSummary(family(), "2027-02-24").end).toBe("2027-02-28");
    expect(weekSummary(family(), "2027-03-23").end).toBe("2027-03-31");
  });
});

describe("recurring items", () => {
  it("moves day 31 to the last day of short months", () => {
    expect(named(build(item("Cartão", 10, 31)), "2027-02", "Cartão").due).toBe("2027-02-28");
  });

  it("keeps the last installment and drops the next", () => {
    const household = family();
    const last = named(household, "2027-07", "Geladeira");
    expect(installmentIn(last.item, last.month)).toBe(10);
    expect(billsIn(household, "2027-08").some(({ item: { name } }) => name === "Geladeira")).toBe(false);
  });

  it("changes an amount from a month onwards without rewriting the past", () => {
    const household = build(item("Aluguel", 1800, 5));
    const edited = editOccurrence(named(household, "2027-06", "Aluguel"), {
      name: "Aluguel",
      category: "casa",
      dueDay: 5,
      cents: 200_000,
      scope: "fromNowOn",
    })(household);
    const amounts = ["2027-05", "2027-06", "2027-07"].map((month) => named(edited, month, "Aluguel").cents);
    expect(amounts).toEqual([180_000, 200_000, 200_000]);
  });

  it("changes a single month when asked", () => {
    const household = build(item("Luz", 180, 15));
    const edited = editOccurrence(named(household, january, "Luz"), {
      name: "Luz",
      category: "casa",
      dueDay: 15,
      cents: 21_000,
      scope: "thisMonth",
    })(household);
    expect(named(edited, january, "Luz").cents).toBe(21_000);
    expect(named(edited, "2027-02", "Luz").cents).toBe(18_000);
  });

  it("keeps history when a bill that was already paid is removed", () => {
    const household = family();
    const removed = removeFrom(named(household, january, "Aluguel"))(household);
    expect(named(removed, january, "Aluguel").settledOn).not.toBeNull();
    expect(billsIn(removed, "2027-02").some(({ item: { name } }) => name === "Aluguel")).toBe(false);
  });

  it("forgets a bill removed before it was ever paid", () => {
    const household = build(item("Engano", 10, 5));
    expect(removeFrom(named(household, january, "Engano"))(household).items).toEqual([]);
  });

  it("keeps unpaid bills from earlier months apart from the month", () => {
    const household = build(item("Água", 90, 10));
    expect(pendingBefore(household, "out", "2027-02").map(({ month }) => month)).toEqual(["2027-01"]);
    expect(pendingBefore(household, "out", january)).toEqual([]);
  });
});

describe("cost of living", () => {
  it("spreads yearly bills over twelve months and adds the margin", () => {
    expect(costOfLiving(family(), january, january)).toBe(642_900);
  });

  it("sets the reserve to three times the cost of living", () => {
    const household = family();
    const reserve = household.goals[0];
    if (!reserve) throw new Error("reserve missing");
    expect(goalTarget(household, reserve, january, january)).toBe(1_928_700);
  });
});

describe("changing how often a yearly bill repeats", () => {
  const yearly = (monthNumber: number) => build(item("IPVA", 1200, 10, { kind: "yearly", monthNumber }));
  const change = (household: Household, month: string, repetition: Repetition, currentMonth = month) =>
    rescheduleItem(named(household, month, "IPVA"), {
      name: "IPVA",
      category: "casa",
      dueDay: 10,
      cents: 120_000,
      repetition,
      currentMonth,
    })(household);

  it.each<[string, Repetition]>([
    ["monthly", { kind: "monthly" }],
    ["another month of the year", { kind: "yearly", monthNumber: 4 }],
    ["installments", { kind: "installments", count: 7, current: 6 }],
  ])("does not invent late bills when it becomes %s", (_, repetition) => {
    expect(pendingBefore(change(yearly(8), "2027-08", repetition), "out", "2027-08")).toEqual([]);
  });

  it("keeps a bill that was really late", () => {
    const household = change(yearly(2), "2028-02", { kind: "monthly" });
    expect(pendingBefore(household, "out", "2028-02").map(({ month }) => month)).toEqual(["2027-02"]);
  });

  it("keeps what was already paid", () => {
    const household = change(pay("IPVA", "2027-02")(yearly(2)), "2028-02", { kind: "monthly" });
    expect(monthResult(household, "2027-02").paidBills).toBe(120_000);
    expect(pendingBefore(household, "out", "2028-02")).toEqual([]);
  });
});

describe("a dialog opened before another tab changed the data", () => {
  const start = build(item("Luz", 180, 15));
  const details = { name: "Luz", category: "casa", dueDay: 15 } as const;

  it("keeps the payment when the amount is edited", () => {
    const shown = named(start, january, "Luz");
    const edited = editOccurrence(shown, { ...details, cents: 20_000, scope: "thisMonth" })(pay("Luz")(start));
    expect(named(edited, january, "Luz")).toMatchObject({ cents: 20_000, settledOn: "2027-01-05" });
  });

  it("keeps the new amount when only the name is edited", () => {
    const shown = named(start, january, "Luz");
    const changed = editOccurrence(shown, { ...details, cents: 25_000, scope: "fromNowOn" })(start);
    const renamed = editOccurrence(shown, { ...details, name: "Energia", cents: 18_000, scope: "thisMonth" })(changed);
    expect(named(renamed, "2027-02", "Energia").cents).toBe(25_000);
  });

  it("pays the new amount", () => {
    const shown = named(start, january, "Luz");
    const changed = editOccurrence(shown, { ...details, cents: 25_000, scope: "fromNowOn" })(start);
    expect(monthResult(settle(shown, "2027-01-05")(changed), january).paidBills).toBe(25_000);
  });

  it("does not bring back a removed bill", () => {
    const shown = named(start, january, "Luz");
    const removed = removeFrom(shown)(start);
    const edited = editOccurrence(shown, { ...details, cents: 20_000, scope: "thisMonth" })(removed);
    expect(occurrencesIn(edited, january)).toEqual([]);
  });

  it("keeps what was saved for a dream and removes only the chosen entry", () => {
    const [first, second] = [contribute("viagem", "2027-01-10", 10_000), contribute("viagem", "2027-01-12", 7_000)];
    const opened = build(trip, first);
    const removedIds = opened.goals.flatMap(({ contributions }) => contributions.map(({ id }) => id));
    const plan = { name: "Praia", target: { kind: "amount", cents: 300_000 }, monthlyCents: 50_000, month: january, removedIds: [] } as const;
    const progress = (household: Household) => household.goals.filter(({ id }) => id === "viagem").map(goalProgress);
    expect(progress(editGoal("viagem", plan)(second(opened)))).toEqual([17_000]);
    expect(progress(editGoal("viagem", { ...plan, removedIds })(second(opened)))).toEqual([7_000]);
  });
});

describe("a completed dream", () => {
  const saved = (reais: number) => build(trip, contribute("viagem", "2027-01-10", reais * 100));
  const reserveIn = (household: Household, month: string, currentMonth = month) => {
    const [reserve] = household.goals;
    return reserve && goalTarget(household, reserve, month, currentMonth);
  };

  it("leaves the cost of living and the reserve in the next month", () => {
    expect(costOfLiving(saved(3000), "2027-02", "2027-02")).toBe(216_000);
    expect(reserveIn(saved(3000), "2027-02")).toBe(648_000);
  });

  it("still counts while it is being saved for, even after part of it was used", () => {
    const household = withdraw("viagem", "2027-01-20", 50_000)(saved(1000));
    expect(costOfLiving(household, "2027-02", "2027-02")).toBe(276_000);
  });

  it("stays out after it is used", () => {
    const household = withdraw("viagem", "2027-01-20", 300_000)(saved(3000));
    expect(costOfLiving(household, "2027-02", "2027-02")).toBe(216_000);
  });

  it("leaves the reserve of the coming months once the plan completes it", () => {
    const household = build(trip);
    expect([january, "2027-06", "2027-07"].map((month) => reserveIn(household, month, january))).toEqual([828_000, 828_000, 648_000]);
  });
});

describe("spending and year", () => {
  it("ranks categories by what was actually paid", () => {
    const ranking = spendingByCategory(family(), january).map(({ category, cents }) => [category, cents]);
    expect(ranking).toEqual([
      ["casa", 192_000],
      ["mercado", 69_500],
    ]);
  });

  it("flags the month where yearly bills do not fit", () => {
    const march = yearAhead(family(), january).find(({ month }) => month === "2027-03");
    expect(march).toMatchObject({ needed: 760_000, outlook: "tight" });
  });

  it("opens each month with the previous closing balance", () => {
    const household = build(item("Salário", 3000, 5, undefined, { direction: "in" }));
    const year = yearAhead(household, january);
    expect(year).toHaveLength(13);
    expect(year.slice(0, 3).map(({ opening, closing }) => [opening, closing])).toEqual([
      [0, 120_000],
      [120_000, 240_000],
      [240_000, 360_000],
    ]);
  });

  it("starts from the real result of finished months", () => {
    const household = build(
      item("Salário", 3000, 5, undefined, { direction: "in" }),
      pay("Salário"),
      spend(1000, "2027-01-10"),
    );
    const february = yearAhead(household, "2027-02")[0];
    expect(february?.closing).toBe(200_000 + 300_000 - 180_000);
    expect(incomesIn(household, "2027-02")).toHaveLength(1);
  });

  it("shows savings only since the household started", () => {
    expect(savingsHistory(family(), "2027-02", 6).map(({ month }) => month)).toEqual(["2027-01", "2027-02"]);
  });
});

describe("changing how often a bill repeats", () => {
  const monthlyByMistake = build(item("IPVA", 2_433, 10));
  const reschedule = (repetition: Repetition, cents = 243_300) =>
    rescheduleItem(named(monthlyByMistake, january, "IPVA"), {
      name: "IPVA",
      category: "transporte",
      dueDay: 10,
      cents,
      repetition,
      currentMonth: january,
    })(monthlyByMistake);

  it("charges a yearly bill only in its month", () => {
    const fixed = reschedule({ kind: "yearly", monthNumber: 3 });
    expect(billsIn(monthlyByMistake, "2027-02")).toHaveLength(1);
    const charged = ["2027-01", "2027-02", "2027-03", "2027-04", "2028-03"].map((month) => billsIn(fixed, month).length);
    expect(charged).toEqual([0, 0, 1, 0, 1]);
    expect(yearlyBillsFrom(fixed, january).map(({ month }) => month)).toEqual(["2027-03"]);
  });

  it("uses the new amount together with the new repetition", () => {
    const fixed = reschedule({ kind: "yearly", monthNumber: 1 }, 250_000);
    expect(named(fixed, january, "IPVA").cents).toBe(250_000);
  });
});

describe("payments already made", () => {
  const paidIn = (household: Household, month: string) => monthResult(household, month).paidBills;
  const clube = (...paidMonths: string[]) => build(item("Clube", 180, 5), ...paidMonths.map((month) => pay("Clube", month)));

  it("survive the removal of an earlier unpaid month", () => {
    const household = clube("2027-02");
    const removed = removeFrom(named(household, january, "Clube"))(household);
    expect(paidIn(removed, "2027-02")).toBe(18_000);
    expect(billsIn(removed, january)).toEqual([]);
    expect(billsIn(removed, "2027-03")).toEqual([]);
  });

  it("survive a new repetition", () => {
    const household = clube(january, "2027-02");
    const yearly = rescheduleItem(named(household, "2027-03", "Clube"), {
      name: "Clube",
      category: "lazer",
      dueDay: 5,
      cents: 20_000,
      repetition: { kind: "yearly", monthNumber: 2 },
      currentMonth: "2027-03",
    })(household);
    expect([january, "2027-02", "2027-03"].map((month) => paidIn(yearly, month))).toEqual([18_000, 18_000, 0]);
    expect(named(yearly, "2028-02", "Clube").cents).toBe(20_000);
  });

  it("are not duplicated when other bills were marked in the same month", () => {
    const household = build(item("Clube", 180, 5), item("Luz", 100, 5), item("Água", 90, 5), pay("Clube"), pay("Luz"), pay("Água"));
    const stopped = removeFrom(named(household, january, "Clube"))(household);
    expect(paidIn(stopped, january)).toBe(paidIn(household, january));
    const moved = rescheduleItem(named(household, january, "Clube"), {
      name: "Clube",
      category: "casa",
      dueDay: 5,
      cents: 18_000,
      repetition: { kind: "yearly", monthNumber: 6 },
      currentMonth: january,
    })(household);
    expect(paidIn(moved, january)).toBe(paidIn(household, january));
  });

  it("can be deleted once they no longer repeat", () => {
    const household = clube(january);
    const stopped = removeFrom(named(household, january, "Clube"))(household);
    expect(paidIn(stopped, january)).toBe(18_000);
    const deleted = removeFrom(named(stopped, january, "Clube"))(stopped);
    expect(deleted.items).toEqual([]);
    expect(deleted.records).toEqual({});
  });
});

describe("a new amount from a month on", () => {
  const change = { name: "Luz", category: "casa" as const, dueDay: 15 };

  it("reaches months that were only renamed or unmarked", () => {
    const start = build(item("Luz", 180, 15), pay("Luz", "2027-03"));
    const unmarked = settle(named(start, "2027-03", "Luz"), null)(start);
    const renamed = editOccurrence(named(unmarked, "2027-02", "Luz"), { ...change, cents: 18_000, scope: "thisMonth" })(unmarked);
    const raised = editOccurrence(named(renamed, january, "Luz"), { ...change, cents: 20_000, scope: "fromNowOn" })(renamed);
    expect([january, "2027-02", "2027-03"].map((month) => named(raised, month, "Luz").cents)).toEqual([20_000, 20_000, 20_000]);
  });
});

it("takes overdue bills out of what should be left", () => {
  const household = build(item("Aluguel", 1000, 5), item("Salário", 3000, 1, undefined, { direction: "in" }), pay("Salário"));
  const [february, march] = yearAhead(household, "2027-02");
  expect(february).toMatchObject({ opening: 300_000, overdue: 100_000, closing: 300_000 + 300_000 - 280_000 - 100_000 });
  expect(march?.overdue).toBe(0);
});

it("lists a yearly bill whose first date is more than a year away", () => {
  const household = build(item("Seguro", 100, 5, { kind: "yearly", monthNumber: 2 }, { startMonth: "2027-03" }));
  expect(yearlyBillsFrom(household, january).map(({ month }) => month)).toEqual(["2028-02"]);
});

describe("investments", () => {
  const treasury = newGoal("Tesouro Direto", { kind: "open" }, [{ from: january, cents: 50_000 }]);

  it("weigh on every month without a final target", () => {
    const before = build();
    const household = saveGoalStartedWith(treasury, 9_000_000)(before);
    expect(monthPlan(household, "2028-01", "2028-01").goals).toBe(50_000);
    expect(monthPlan(household, january, january).needed - monthPlan(before, january, january).needed).toBe(50_000);
  });

  it("stop weighing on the month once the optional target is reached", () => {
    const withTarget: Goal = { ...treasury, target: { kind: "open", cents: 120_000 } };
    const household = saveGoalStartedWith(withTarget, 90_000)(build());
    expect(goalTarget(household, withTarget, january, january)).toBe(120_000);
    expect(monthPlan(household, january, january).goals).toBe(30_000);
    expect(monthPlan(saveGoalStartedWith(withTarget, 120_000)(build()), january, january).goals).toBe(0);
  });

  it("do not change the safety reserve", () => {
    const before = build();
    expect(costOfLiving(saveGoal(treasury)(before), january, january)).toBe(costOfLiving(before, january, january));
  });

  it("keep the reserve target still when saving more for it each month", () => {
    const before = build();
    const [reserve] = before.goals;
    if (!reserve) throw new Error("reserve missing");
    const faster = { ...reserve, monthly: [{ from: january, cents: 170_000 }] };
    const household = saveGoal(faster)(before);
    expect(goalTarget(household, faster, january, january)).toBe(goalTarget(before, reserve, january, january));
    expect(monthPlan(household, january, january).goals).toBe(170_000);
  });

  it("keep what was already invested out of the month", () => {
    const household = saveGoalStartedWith(treasury, 9_000_000)(build());
    expect(household.goals.at(-1)?.contributions).toMatchObject([{ date: "2026-12-31", cents: 9_000_000 }]);
    expect(monthResult(household, january)).toMatchObject({ contributed: 0, left: 0 });
    expect(yearAhead(household, "2027-02")[0]?.opening).toBe(0);
  });

  it("leave the available money without becoming spending", () => {
    const household = build(saveGoal(treasury), contribute(treasury.id, "2027-01-10", 50_000));
    expect(monthResult(household, january)).toMatchObject({ spent: 0, contributed: 50_000, saved: 0, left: -50_000 });
    expect(spendingByCategory(household, january)).toEqual([]);
  });
});

describe("a month without the bill or income", () => {
  const start = () => build(item("Salário", 5000, 5, undefined, { direction: "in" }), item("Luz", 180, 15));
  const skipped = (household: Household, name: string) => skip(named(household, january, name), "2027-01-20")(household);

  it("stops waiting for it and keeps the next months", () => {
    const household = skipped(skipped(start(), "Salário"), "Luz");
    expect(yearAhead(household, "2027-02")[0]).toMatchObject({ opening: 0, pendingIncome: 0, overdue: 0, income: 500_000 });
    expect(pendingBefore(household, "out", "2027-02")).toEqual([]);
    expect(spendingByCategory(household, january)).toEqual([]);
  });

  it("leaves nothing behind when it stops repeating", () => {
    const household = skipped(start(), "Luz");
    const stopped = removeFrom(named(household, january, "Luz"))(household);
    expect(stopped.items.map(({ name }) => name)).toEqual(["Salário"]);
  });

  it("shows the next year of a yearly bill", () => {
    const household = skipped(build(item("IPVA", 900, 10, { kind: "yearly", monthNumber: 1 })), "IPVA");
    expect(yearlyBillsFrom(household, january).map(({ month }) => month)).toEqual(["2028-01"]);
  });

  it("stays out of the balance when the repetition changes", () => {
    const household = skipped(start(), "Luz");
    const longer = rescheduleItem(named(household, january, "Luz"), {
      name: "Luz",
      category: "casa",
      dueDay: 15,
      cents: 18_000,
      repetition: { kind: "yearly", monthNumber: 1 },
      currentMonth: january,
    })(household);
    expect(monthResult(longer, january).paidBills).toBe(0);
    expect(named(longer, "2028-01", "Luz").cents).toBe(18_000);
  });

  it("goes back to the usual amount when unmarked", () => {
    const household = skipped(start(), "Luz");
    const restored = settle(named(household, january, "Luz"), null)(household);
    expect(named(restored, january, "Luz")).toMatchObject({ cents: 18_000, settledOn: null });
  });
});

describe("real balance", () => {
  const salary = item("Salário", 5000, 5, undefined, { direction: "in" });
  const openingIn = (household: Household, month: string) => yearAhead(household, month)[0]?.opening;
  const closingIn = (household: Household, month: string) => yearAhead(household, month)[0]?.closing;
  const goalNamed = (household: Household, name: string) => {
    const found = household.goals.find((goal) => goal.name === name);
    if (!found) throw new Error(`${name} not found`);
    return found;
  };
  const onTrip = (apply: (goal: Goal) => (household: Household) => Household) => (household: Household) =>
    apply(goalNamed(household, "Viagem"))(household);
  const save = (reais: number, date: string) => onTrip((goal) => contribute(goal.id, date, reais * 100));
  const use = (reais: number, date: string) => onTrip((goal) => withdraw(goal.id, date, reais * 100));
  const erase = (date: string) => onTrip((goal) => removeGoal(goal.id, date));

  it("expects income from earlier months that was never marked", () => {
    const forgotten = build(salary, item("Aluguel", 2000, 5), pay("Aluguel"));
    const [february, march] = yearAhead(forgotten, "2027-02");
    expect(february?.pendingIncome).toBe(500_000);
    expect(march?.pendingIncome).toBe(0);
    expect(february?.closing).toBe(closingIn(pay("Salário")(forgotten), "2027-02"));
  });

  it("takes overspending in the current month out of what should be left", () => {
    const within = build(salary, spend(1000, "2027-01-10"));
    expect(closingIn(within, january)).toBe(closingIn(build(salary), january));
    const beyond = build(salary, spend(9000, "2027-01-10"));
    expect(yearAhead(beyond, january)[0]).toMatchObject({
      beyondPlan: 720_000,
      result: -400_000,
      closing: -400_000,
      outlook: "tight",
    });
  });

  it("takes extra savings in the current month out of what should be left", () => {
    const household = build(trip, save(800, "2027-01-10"));
    expect(yearAhead(household, january)[0]?.beyondPlan).toBe(30_000);
  });

  it("charges a trip paid with savings only once", () => {
    const start = build(salary, pay("Salário"), trip);
    const travelled = build(salary, pay("Salário"), trip, save(3000, "2027-01-10"), use(3000, "2027-02-10"), spend(3000, "2027-02-10", "lazer"));
    expect((openingIn(start, "2027-03") ?? 0) - (openingIn(travelled, "2027-03") ?? 0)).toBe(300_000);
  });

  it("does not ask again for a dream that was already used", () => {
    const household = build(trip, save(3000, "2027-01-10"), use(3000, "2027-01-20"));
    const goal = goalNamed(household, "Viagem");
    expect([savedInGoal(goal), goalProgress(goal)]).toEqual([0, 300_000]);
    expect(monthPlan(household, "2027-02", "2027-02").goals).toBe(0);
  });

  it("asks again for a reserve that was used", () => {
    const start = build();
    const [reserve] = start.goals;
    if (!reserve) throw new Error("reserve missing");
    const planned: Goal = { ...reserve, monthly: [{ from: january, cents: 1_000_000 }] };
    const full = contribute(planned.id, "2027-01-10", 648_000)(saveGoal(planned)(start));
    expect(monthPlan(full, "2027-02", "2027-02").goals).toBe(0);
    const used = withdraw(reserve.id, "2027-01-20", 100_000)(full);
    expect(monthPlan(used, "2027-02", "2027-02").goals).toBe(100_000);
  });

  it("keeps earlier months still when a dream is erased", () => {
    const before = build(salary, pay("Salário"), trip, save(1000, "2027-01-10"));
    const erased = erase("2027-02-10")(before);
    expect(openGoals(erased).map(({ name }) => name)).toEqual(["Reserva de segurança"]);
    expect(monthResult(erased, january)).toEqual(monthResult(before, january));
    expect(monthResult(erased, "2027-02").withdrawn).toBe(100_000);
    expect(monthPlan(erased, "2027-02", "2027-02").goals).toBe(0);
  });

  it("does not turn money saved before the start into balance when a dream is erased", () => {
    const household = build(onTripStartedWith(9000), save(1000, "2027-01-10"), erase("2027-02-10"));
    expect(openingIn(household, "2027-03")).toBe(0);
    expect(build(onTripStartedWith(9000), erase("2027-02-10")).goals).toHaveLength(1);
  });

  function onTripStartedWith(reais: number) {
    return (household: Household) => saveGoalStartedWith(goalNamed(trip(household), "Viagem"), reais * 100)(household);
  }
});

describe("a corrected repetition", () => {
  const details = { name: "Curso", category: "escola" as const, dueDay: 5 };

  it("keeps each month's amount when only the number of installments changes", () => {
    const course = build(item("Curso", 100, 5, { kind: "installments", count: 10, current: 1 }));
    const costlier = editOccurrence(named(course, january, "Curso"), { ...details, cents: 15_000, scope: "thisMonth" })(course);
    const longer = rescheduleItem(named(costlier, january, "Curso"), {
      ...details,
      cents: 15_000,
      repetition: { kind: "installments", count: 12, current: 1 },
      currentMonth: january,
    })(costlier);
    expect([january, "2027-02", "2027-12"].map((month) => named(longer, month, "Curso").cents)).toEqual([15_000, 10_000, 10_000]);
  });

  it("brings back a bill that had stopped", () => {
    const course = build(item("Curso", 100, 5));
    const stopped = removeFrom(named(course, "2027-02", "Curso"))(course);
    const yearly = rescheduleItem(named(stopped, january, "Curso"), {
      ...details,
      cents: 10_000,
      repetition: { kind: "yearly", monthNumber: 6 },
      currentMonth: january,
    })(stopped);
    expect(billsIn(yearly, "2027-06")).toHaveLength(1);
  });
});

describe("year with a dream that gets completed", () => {
  const plannedGoals = (household: Household, month: string) =>
    yearAhead(household, month).map(({ needed }) => (needed - 180_000) / 100);

  it("stops asking once the planned savings reach the target", () => {
    expect(plannedGoals(build(trip), january)).toEqual([500, 500, 500, 500, 500, 500, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("asks only for what is missing in the last month", () => {
    const [dream] = build(trip).goals.slice(-1);
    if (!dream) throw new Error("goal missing");
    const household = contribute(dream.id, "2027-01-10", 80_000)(build(trip));
    expect(plannedGoals(household, january).slice(0, 7)).toEqual([500, 500, 500, 500, 500, 200, 0]);
  });
});

it("keeps both contributions made from the same goal on screen", () => {
  const household = build(trip, contribute("viagem", "2027-01-10", 10_000), contribute("viagem", "2027-01-11", 20_000));
  expect(household.goals.map(savedInGoal)).toEqual([0, 30_000]);
});

it("explains every cent of what should be left in the year", () => {
  const household = build(
    item("Salário", 5000, 5, undefined, { direction: "in" }),
    item("Aluguel", 2000, 5),
    trip,
    contribute("viagem", "2027-01-10", 80_000),
    withdraw("viagem", "2027-02-10", 30_000),
    spend(2500, "2027-02-11"),
  );
  for (const { opening, income, pendingIncome, withdrawn, overdue, needed, beyondPlan, closing } of yearAhead(household, "2027-02")) {
    expect(opening + income + pendingIncome + withdrawn - overdue - needed - beyondPlan).toBe(closing);
  }
});
