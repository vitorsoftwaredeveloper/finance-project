import { monthName, monthsFrom } from "../../domain/calendar";

export const monthOptions = monthsFrom("2024-01", 12).map((month, index) => ({
  value: String(index + 1),
  label: monthName(month),
}));
