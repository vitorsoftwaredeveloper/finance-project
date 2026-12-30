import { useSyncExternalStore } from "react";
import { today } from "../domain/calendar";

const checkEvery = 30_000;

function subscribe(listener: () => void) {
  const timer = setInterval(listener, checkEvery);
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

export const useToday = () => useSyncExternalStore(subscribe, today);
