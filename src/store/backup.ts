import type { Day } from "../domain/calendar";
import type { Household } from "../domain/household";
import { serialize } from "./householdFile";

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

export async function saveBackup(household: Household, savedOn: Day): Promise<boolean> {
  const file = new File([serialize(household, savedOn)], `meu-mes-${savedOn}.json`, {
    type: "application/json",
  });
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
