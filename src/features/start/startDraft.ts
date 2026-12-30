import { safely } from "../../store/safely";
import { type Answers, answersSchema } from "./answers";

const draftKey = "meu-mes:comeco:1";

export function readDraft(): Answers | null {
  const saved: unknown = safely(() => JSON.parse(sessionStorage.getItem(draftKey) ?? "null"), null);
  return answersSchema.safeParse(saved).data ?? null;
}

export const writeDraft = (answers: Answers) =>
  safely(() => sessionStorage.setItem(draftKey, JSON.stringify(answers)), undefined);

export const clearDraft = () => safely(() => sessionStorage.removeItem(draftKey), undefined);
