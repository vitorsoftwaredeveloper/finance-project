import { useSyncExternalStore } from "react";
import { clockDay } from "../domain/calendar";
import type { Change } from "../domain/changes";
import type { Household } from "../domain/household";
import { parse, serialize } from "./householdFile";

const storageKey = "meu-mes";
const damagedKey = "meu-mes:danificado";

type Notice = { id: number; message: string; undo: () => void };

type State = {
  household: Household | null;
  problem: "notSaved" | "damaged" | "newer" | null;
  notice: Notice | null;
};

function readStorage(): Pick<State, "household" | "problem"> {
  try {
    const text = localStorage.getItem(storageKey);
    if (!text) return { household: null, problem: null };
    const file = parse(text);
    if (file.ok) return { household: file.household, problem: null };
    if (file.problem === "newer") return { household: null, problem: "newer" };
    localStorage.setItem(damagedKey, text);
    return { household: null, problem: "damaged" };
  } catch {
    return { household: null, problem: "notSaved" };
  }
}

export function readDamaged(): string | null {
  try {
    return localStorage.getItem(damagedKey);
  } catch {
    return null;
  }
}

function writeStorage(household: Household | null): State["problem"] {
  try {
    if (household) localStorage.setItem(storageKey, serialize(household, clockDay()));
    else localStorage.removeItem(storageKey);
    return null;
  } catch {
    return "notSaved";
  }
}

let lastNoticeId = 0;
let state: State = { ...readStorage(), notice: null };
const listeners = new Set<() => void>();

function publish(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

window.addEventListener("storage", ({ key }) => {
  if (key === storageKey || key === null) publish({ ...readStorage(), notice: null });
});

export function replaceHousehold(household: Household | null, message?: string) {
  const previous = state.household;
  publish({
    household,
    problem: writeStorage(household),
    notice: message
      ? {
          id: ++lastNoticeId,
          message,
          undo: () => replaceHousehold(previous),
        }
      : null,
  });
  if (household) void navigator.storage?.persist?.();
}

export function eraseEverything() {
  replaceHousehold(null);
  try {
    localStorage.removeItem(damagedKey);
  } catch {
    return;
  }
}

export function change(apply: Change, message?: string) {
  if (state.household) replaceHousehold(apply(state.household), message);
}

export const dismissNotice = () => publish({ ...state, notice: null });

export const useStore = () => useSyncExternalStore(subscribe, () => state);

export function useHousehold(): Household {
  const { household } = useStore();
  if (!household) throw new Error("Household screens need a household");
  return household;
}
