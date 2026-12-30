import { clockDay } from "../domain/calendar";
import type { Change, Household } from "../domain/household";
import { createStore } from "./externalStore";
import { parse, serialize } from "./householdFile";
import { safely } from "./safely";

const storageKey = "meu-mes";
const damagedKey = "meu-mes:danificado";

type Notice = { id: number; message: string; undo: () => void };

type State = {
  household: Household | null;
  problem: "notSaved" | "damaged" | "newer" | null;
  notice: Notice | null;
};

function readStorage(): State {
  const text = safely(() => localStorage.getItem(storageKey), null);
  if (!text) return { household: null, problem: null, notice: null };
  const file = parse(text);
  if (file.ok) return { household: file.household, problem: null, notice: null };
  if (file.problem === "newer") return { household: null, problem: "newer", notice: null };
  safely(() => localStorage.setItem(damagedKey, text), undefined);
  return { household: null, problem: "damaged", notice: null };
}

export const readDamaged = () => safely(() => localStorage.getItem(damagedKey), null);

const writeStorage = (household: Household | null): State["problem"] =>
  safely(() => {
    if (household) localStorage.setItem(storageKey, serialize(household, clockDay()));
    else localStorage.removeItem(storageKey);
    return null;
  }, "notSaved");

let lastNoticeId = 0;
const store = createStore(readStorage());

window.addEventListener("storage", ({ key }) => {
  if (key === storageKey || key === null) store.set(readStorage());
});

export function replaceHousehold(household: Household | null, message?: string) {
  const previous = store.get().household;
  store.set({
    household,
    problem: writeStorage(household),
    notice: message ? { id: ++lastNoticeId, message, undo: () => replaceHousehold(previous) } : null,
  });
  if (household) void navigator.storage?.persist?.();
}

export function eraseEverything() {
  replaceHousehold(null);
  safely(() => localStorage.removeItem(damagedKey), undefined);
}

export function change(apply: Change, message?: string) {
  const { household } = store.get();
  if (household) replaceHousehold(apply(household), message);
}

export const dismissNotice = () => store.set({ ...store.get(), notice: null });

export const useStore = store.useCurrent;

export function useHousehold(): Household {
  const { household } = useStore();
  if (!household) throw new Error("Household screens need a household");
  return household;
}
