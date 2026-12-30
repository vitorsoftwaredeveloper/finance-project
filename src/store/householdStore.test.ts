import { beforeEach, expect, it, vi } from "vitest";
import { newHousehold, saveExpense } from "../domain/household";
import { addItem } from "../domain/itemChanges";
import { parse, serialize, version } from "./householdFile";

const sample = () =>
  saveExpense({ id: "1", date: "2027-01-10", cents: 4_200, category: "mercado", note: "feira" })(
    addItem({
      name: "Luz",
      direction: "out",
      category: "casa",
      dueDay: 15,
      repetition: { kind: "monthly" },
      month: "2027-01",
      currentMonth: "2027-01",
      cents: 18_000,
    })(newHousehold("2027-01-02", 45_000)),
  );

const openApp = () => {
  vi.resetModules();
  return import("./householdStore");
};

const stored = () => {
  const file = parse(localStorage.getItem("meu-mes") ?? "");
  return file.ok ? file.household : null;
};

beforeEach(() => localStorage.clear());

it("restores exactly what was exported", () => {
  const household = sample();
  expect(parse(serialize(household, "2027-01-12"))).toEqual({
    ok: true,
    household,
    savedOn: "2027-01-12",
  });
});

it.each([
  ["", "unreadable"],
  ["{ broken", "unreadable"],
  ['{"app":"other","version":1,"savedOn":"2027-01-01"}', "unreadable"],
  ['{"app":"meu-mes","version":1,"savedOn":"2027-01-01","household":{}}', "unreadable"],
  ['{"app":"meu-mes","version":99,"savedOn":"2027-01-01"}', "newer"],
])("rejects %s", (text, problem) => {
  expect(parse(text)).toEqual({ ok: false, problem });
});

it("keeps data after closing and opening the app", async () => {
  const { replaceHousehold } = await openApp();
  const household = sample();
  replaceHousehold(household);
  const { useStore } = await openApp();
  const { renderHook } = await import("@testing-library/react");
  expect(renderHook(() => useStore()).result.current.household).toEqual(household);
});

it("moves a start in 2026 to January 2027", () => {
  const file = parse(serialize({ ...sample(), startedOn: "2026-12-30" }, "2026-12-30"));
  expect(file).toMatchObject({ ok: true, savedOn: "2026-12-30", household: { startedOn: "2027-01-01" } });
});

it("undoes the last change", async () => {
  const { change, replaceHousehold, useStore } = await openApp();
  const { renderHook, act } = await import("@testing-library/react");
  const { result } = renderHook(() => useStore());
  act(() => replaceHousehold(sample()));
  act(() => change((household) => ({ ...household, expenses: [] }), "Apagado"));
  expect(stored()?.expenses).toEqual([]);
  act(() => result.current.notice?.undo());
  expect(stored()?.expenses).toHaveLength(1);
});

it("sets damaged data aside instead of losing it", async () => {
  localStorage.setItem("meu-mes", "{ broken");
  const { useStore } = await openApp();
  const { renderHook } = await import("@testing-library/react");
  expect(renderHook(() => useStore()).result.current.problem).toBe("damaged");
  expect(localStorage.getItem("meu-mes:danificado")).toBe("{ broken");
});

it("leaves data from a newer version untouched", async () => {
  const text = JSON.stringify({ app: "meu-mes", version: 99, savedOn: "2027-01-01" });
  localStorage.setItem("meu-mes", text);
  const { useStore } = await openApp();
  const { renderHook } = await import("@testing-library/react");
  expect(renderHook(() => useStore()).result.current.problem).toBe("newer");
  expect(localStorage.getItem("meu-mes")).toBe(text);
  expect(localStorage.getItem("meu-mes:danificado")).toBeNull();
});

it("erases damaged data together with everything else", async () => {
  localStorage.setItem("meu-mes", "{ broken");
  const { eraseEverything, replaceHousehold } = await openApp();
  replaceHousehold(sample());
  eraseEverything();
  expect(localStorage).toHaveLength(0);
});

it("warns when the browser refuses to save", async () => {
  const { replaceHousehold, useStore } = await openApp();
  const { renderHook, act } = await import("@testing-library/react");
  const { result } = renderHook(() => useStore());
  const refuse = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  act(() => replaceHousehold(sample()));
  expect(result.current.problem).toBe("notSaved");
  refuse.mockRestore();
});

it.each(Array.from({ length: version - 1 }, (_, index) => index + 1))("opens copies saved by version %i", (older) => {
  const household = sample();
  const [reserve] = household.goals;
  const [bill] = household.items;
  const installments = { kind: "installments", count: 10 };
  const old = {
    ...household,
    goals: [{ ...reserve, withdrawals: undefined, closed: undefined }],
    items: [{ ...bill, schedule: installments }],
  };
  const text = JSON.stringify({ app: "meu-mes", version: older, savedOn: "2027-01-01", household: old });
  expect(parse(text)).toEqual({
    ok: true,
    household: { ...household, items: [{ ...bill, schedule: { ...installments, first: 1 } }] },
    savedOn: "2027-01-01",
  });
});

it("keeps an overdrawn opening balance in the copy", () => {
  const household = { ...sample(), openingCents: -50_000 };
  expect(parse(serialize(household, "2027-01-12"))).toMatchObject({ ok: true, household: { openingCents: -50_000 } });
});

it("keeps used savings and closed goals in the copy", () => {
  const household = sample();
  const goals = household.goals.map((goal) => ({
    ...goal,
    withdrawals: [{ id: "1", date: "2027-01-10", cents: 100 }],
    closed: true,
  }));
  expect(parse(serialize({ ...household, goals }, "2027-01-12"))).toMatchObject({ ok: true, household: { goals } });
});

const expenseOf = (id: string) =>
  saveExpense({ id, date: "2027-01-11", cents: 500, category: "lazer", note: "" });

const expenseIds = () => stored()?.expenses.map(({ id }) => id);

it("keeps what another tab saved while this one was asleep", async () => {
  const { replaceHousehold, change } = await openApp();
  replaceHousehold(sample());
  localStorage.setItem("meu-mes", serialize(expenseOf("other")(sample()), "2027-01-12"));
  change(expenseOf("mine"));
  expect(expenseIds()).toEqual(["1", "other", "mine"]);
});

it("does not undo over what another tab saved", async () => {
  const { replaceHousehold, change, useStore } = await openApp();
  const { renderHook } = await import("@testing-library/react");
  replaceHousehold(sample());
  change(expenseOf("mine"), "Gasto salvo");
  const { notice } = renderHook(() => useStore()).result.current;
  const saved = stored();
  if (!saved) throw new Error("nothing stored");
  localStorage.setItem("meu-mes", serialize(expenseOf("other")(saved), "2027-01-12"));
  notice?.undo();
  expect(expenseIds()).toEqual(["1", "mine", "other"]);
});

it("shows what another tab saved when it wakes up", async () => {
  const { replaceHousehold, useStore } = await openApp();
  const { act, renderHook } = await import("@testing-library/react");
  replaceHousehold(sample());
  const { result } = renderHook(() => useStore());
  localStorage.setItem("meu-mes", serialize(expenseOf("other")(sample()), "2027-01-12"));
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(result.current.household?.expenses.map(({ id }) => id)).toEqual(["1", "other"]);
});

it("keeps unsaved changes in memory when the browser refuses to save", async () => {
  const { replaceHousehold, change, useStore } = await openApp();
  const { renderHook } = await import("@testing-library/react");
  replaceHousehold(sample());
  const refuse = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("full");
  });
  change(expenseOf("first"));
  change(expenseOf("second"));
  refuse.mockRestore();
  expect(renderHook(() => useStore()).result.current.household?.expenses.map(({ id }) => id)).toEqual(["1", "first", "second"]);
});
