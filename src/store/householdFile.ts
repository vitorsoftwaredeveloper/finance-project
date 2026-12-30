import { z } from "zod";
import type { Day } from "../domain/calendar";
import { type Household, householdSchema } from "../domain/household";

const appId = "meu-mes";
const version = 5;
const readableVersions = [1, 2, 3, 4, version];

const envelope = z.object({ app: z.literal(appId), version: z.int(), savedOn: z.iso.date() });
const currentFile = envelope.extend({ version: z.literal(readableVersions), household: householdSchema });

export type FileProblem = "unreadable" | "newer";
export type ParsedFile =
  | { ok: true; household: Household; savedOn: Day }
  | { ok: false; problem: FileProblem };

export const serialize = (household: Household, savedOn: Day) =>
  JSON.stringify({ app: appId, version, savedOn, household }, null, 2);

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function parse(text: string): ParsedFile {
  const content = parseJson(text);
  const file = currentFile.safeParse(content);
  if (file.success) return { ok: true, household: file.data.household, savedOn: file.data.savedOn };
  const header = envelope.safeParse(content);
  return {
    ok: false,
    problem: header.success && header.data.version > version ? "newer" : "unreadable",
  };
}
