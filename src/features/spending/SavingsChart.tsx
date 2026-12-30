import { type Month, shortMonthName } from "../../domain/calendar";
import { type Cents, formatMoney } from "../../domain/money";

export function SavingsChart({ history }: { history: { month: Month; saved: Cents }[] }) {
  const largest = Math.max(1, ...history.map(({ saved }) => Math.abs(saved)));
  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-bold">Economia mês a mês</h2>
      <ol className="grid gap-2">
        {history.map(({ month, saved }) => (
          <li key={month} className="flex flex-wrap items-center gap-x-3">
            <span className="w-10 text-soft">{shortMonthName(month)}</span>
            <span aria-hidden className="h-4 min-w-8 flex-1">
              <span
                className={`block h-full rounded-sm ${saved < 0 ? "bg-tomato" : "bg-green"}`}
                style={{ width: `${(Math.abs(saved) / largest) * 100}%` }}
              />
            </span>
            <span className={`amount text-right font-semibold ${saved < 0 ? "text-tomato" : ""}`}>{formatMoney(saved)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
