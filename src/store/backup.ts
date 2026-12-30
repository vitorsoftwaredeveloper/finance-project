import { clockDay } from "../domain/calendar";
import { type Household, setPreferences } from "../domain/household";
import { serialize } from "./householdFile";
import { change } from "./householdStore";

const prefersSharing = () => window.matchMedia("(pointer: coarse)").matches;

const downloadGrace = 60_000;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), downloadGrace);
}

export async function backUp(household: Household) {
  const stamp = setPreferences({ lastBackupOn: clockDay() });
  if (await saveCopy(stamp(household))) change(stamp);
}

const saveCopy = (household: Household) =>
  handOver(new File([serialize(household, clockDay())], `meu-mes-${clockDay()}.json`, { type: "application/json" }));

export const saveDamaged = (text: string) =>
  handOver(new File([text], `meu-mes-danificado-${clockDay()}.txt`, { type: "text/plain" }));

async function handOver(file: File): Promise<boolean> {
  if (!prefersSharing() || !navigator.canShare?.({ files: [file] })) {
    download(file);
    return true;
  }
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return false;
    download(file);
    return true;
  }
}
