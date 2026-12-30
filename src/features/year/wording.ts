import { type Month, monthNameFrom } from "../../domain/calendar";
import type { YearMonth } from "../../domain/summary";

const namedMonths = 2;

export function headline(year: YearMonth[], currentMonth: Month) {
  const tight = year.filter(({ outlook }) => outlook === "tight").map(({ month }) => monthNameFrom(currentMonth, month));
  if (tight.length === 0) return null;
  if (tight.length > namedMonths) return `${tight.length} meses apertam`;
  return `${tight.join(" e ")} ${tight.length === 1 ? "aperta" : "apertam"}`;
}

function redPeriod(year: Pick<YearMonth, "month" | "closing">[], currentMonth: Month) {
  const red = year.filter(({ closing }) => closing < 0);
  const start = year.findIndex(({ closing }) => closing < 0);
  const end = year.findLastIndex(({ closing }) => closing < 0);
  const nameAt = (index: number) => monthNameFrom(currentMonth, year[index]?.month ?? currentMonth);
  if (red.length === 0) return null;
  if (red.length === year.length) return "o ano todo";
  if (red.length === 1) return `em ${nameAt(start)}`;
  if (red.length <= end - start) return `em ${red.length} meses`;
  if (start === 0) return `até ${nameAt(end)}`;
  return end === year.length - 1 ? `a partir de ${nameAt(start)}` : `de ${nameAt(start)} a ${nameAt(end)}`;
}

export function inTheRed(year: Pick<YearMonth, "month" | "closing">[], currentMonth: Month) {
  const period = redPeriod(year, currentMonth);
  return period && `Banco no vermelho ${period}`;
}
