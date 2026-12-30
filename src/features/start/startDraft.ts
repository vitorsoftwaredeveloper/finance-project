import type { Answers } from "./buildHousehold";

const draftKey = "meu-mes:comeco:1";

export function readDraft(): Answers | null {
  try {
    return JSON.parse(sessionStorage.getItem(draftKey) ?? "null") as Answers | null;
  } catch {
    return null;
  }
}

export function writeDraft(answers: Answers) {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify(answers));
  } catch {
    return;
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(draftKey);
  } catch {
    return;
  }
}
