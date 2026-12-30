export type Day = string;
export type Month = string;

const pad = (value: number) => String(value).padStart(2, "0");

const monthParts = (month: Month) => {
  const [year, number] = month.split("-").map(Number);
  return { year: year ?? 0, number: number ?? 1 };
};

const toDate = (day: Day) => new Date(`${day}T12:00:00`);

const toDay = (date: Date): Day =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const firstDay: Day = "2027-01-01";

export const notBeforeFirstDay = (day: Day): Day => (day < firstDay ? firstDay : day);

export const clockDay = (): Day => toDay(new Date());

export const today = (): Day => notBeforeFirstDay(clockDay());

export const monthOf = (day: Day): Month => day.slice(0, 7);

export const dayNumber = (day: Day) => Number(day.slice(8));

export const monthNumber = (month: Month) => monthParts(month).number;

export function addMonths(month: Month, count: number): Month {
  const { year, number } = monthParts(month);
  const index = year * 12 + number - 1 + count;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function monthsBetween(start: Month, end: Month) {
  const from = monthParts(start);
  const to = monthParts(end);
  return (to.year - from.year) * 12 + to.number - from.number;
}

export const monthsFrom = (start: Month, count: number): Month[] =>
  Array.from({ length: Math.max(0, count) }, (_, index) => addMonths(start, index));

export const monthsUntil = (start: Month, end: Month) => monthsFrom(start, monthsBetween(start, end));

export const earlierMonth = (a: Month, b: Month) => (a < b ? a : b);

export const laterMonth = (a: Month, b: Month) => (a > b ? a : b);

export const sameYear = (a: Month, b: Month) => monthParts(a).year === monthParts(b).year;

export function dayIn(month: Month, number: number): Day {
  const { year, number: monthIndex } = monthParts(month);
  const lastDay = new Date(year, monthIndex, 0).getDate();
  return `${month}-${pad(Math.min(number, lastDay))}`;
}

export const daysBetween = (start: Day, end: Day) =>
  Math.round((toDate(end).getTime() - toDate(start).getTime()) / 86_400_000);

const weekStarts = [1, 9, 16, 23];
export const weeksPerMonth = weekStarts.length;

export function weekOf(day: Day) {
  const month = monthOf(day);
  const index = weekStarts.findLastIndex((start) => start <= dayNumber(day));
  const nextStart = weekStarts[index + 1];
  return {
    start: dayIn(month, weekStarts[index] ?? 1),
    end: dayIn(month, nextStart ? nextStart - 1 : 31),
  };
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("pt-BR", options);
  return (day: Day) => formatter.format(toDate(day));
};

const longMonth = format({ month: "long" });
const shortMonth = format({ month: "short" });

export const shortDate = format({ day: "2-digit", month: "2-digit", year: "numeric" });
export const monthName = (month: Month) => longMonth(`${month}-01`);
export const dayAndMonth = (day: Day) =>
  `${dayNumber(day) === 1 ? "1º" : dayNumber(day)} de ${monthName(monthOf(day))}`;
const yearIfOther = (month: Month, currentMonth: Month) =>
  sameYear(month, currentMonth) ? "" : ` de ${monthParts(month).year}`;
export const monthNameFrom = (currentMonth: Month, month: Month) =>
  `${monthName(month)}${yearIfOther(month, currentMonth)}`;
export const dayAndMonthFrom = (currentMonth: Month, day: Day) =>
  `${dayAndMonth(day)}${yearIfOther(monthOf(day), currentMonth)}`;
export const shortMonthName = (month: Month) => shortMonth(`${month}-01`).replace(".", "");
export const monthTitle = (month: Month) => {
  const name = monthName(month);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${monthParts(month).year}`;
};
