import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { type Month, addMonths, dayNumber, monthName, monthOf } from "../../domain/calendar";
import { type Cents, formatMoney } from "../../domain/money";
import { monthPlan, monthResult, savingsHistory, spendingByCategory } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { categories } from "../../ui/categories";
import { MonthPicker, Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { useExpenseEditor } from "../shell/Shell";
import { SavingsChart } from "./SavingsChart";

const historyLength = 6;

function comparison(cents: Cents, previous: Cents, month: string) {
  const difference = cents - previous;
  if (difference === 0) return `Igual a ${month}`;
  return `${formatMoney(Math.abs(difference))} a ${difference > 0 ? "mais" : "menos"} que ${month}`;
}

export function SpendingPage() {
  const household = useHousehold();
  const { openExpense } = useExpenseEditor();
  const currentMonth = monthOf(useToday());
  const firstMonth = monthOf(household.startedOn);
  const [chosenMonth, setMonth] = useState<Month | null>(null);
  const month = chosenMonth ?? currentMonth;

  const { received, daily, spent, saved } = monthResult(household, month);
  const allowance = monthPlan(household, month).daily;
  const ranking = spendingByCategory(household, month);
  const previousMonth = addMonths(month, -1);
  const comparable = previousMonth >= firstMonth && month < currentMonth;
  const previous = new Map(
    spendingByCategory(household, previousMonth).map(({ category, cents }) => [category, cents]),
  );
  const positiveTitle = month === currentMonth ? "Sobrou até agora" : "Economia";
  const savedTitle = saved < 0 ? "Saiu mais do que entrou" : positiveTitle;
  const history = savingsHistory(household, month, historyLength);

  return (
    <Page title="Resumo" aside={<MonthPicker month={month} min={firstMonth} max={currentMonth} onChange={setMonth} />}>
      <div className="two-columns wide:grid-rows-[auto_1fr]">
        <section className="grid grid-cols-[minmax(0,1fr)] gap-2 wide:col-start-1 wide:row-span-2 wide:row-start-1">
          <h2 className="text-lg font-bold">Para onde foi</h2>
          {ranking.length === 0 && <p className="text-soft">Nenhum gasto em {monthName(month)}.</p>}
          <ul>
            {ranking.map(({ category, cents, bills, expenses }) => {
              const { label, Icon } = categories[category];
              return (
                <li key={category} className="border-b border-line last:border-0">
                  <details className="group">
                    <summary className="grid list-none grid-cols-[minmax(0,1fr)] gap-2 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="flex flex-wrap items-center gap-x-3">
                        <Icon aria-hidden className="shrink-0 text-green" />
                        <span className="min-w-0 flex-1 font-semibold wrap-anywhere">{label}</span>
                        <span className="amount font-bold">{formatMoney(cents)}</span>
                        <ChevronDown aria-hidden className="shrink-0 text-soft transition-transform duration-150 group-open:rotate-180" />
                      </span>
                      <Ribbon label={`${label} no total gasto`} value={cents} total={ranking[0]?.cents ?? 0} />
                      {comparable && (
                        <span className="text-[0.95rem] text-soft">
                          {comparison(cents, previous.get(category) ?? 0, monthName(previousMonth))}
                        </span>
                      )}
                    </summary>
                    <ul className="pb-3 pl-9">
                      {bills.map(({ key, item, cents: paid }) => (
                        <li key={key} className="flex min-h-12 items-center justify-between gap-3">
                          <span className="min-w-0 wrap-anywhere">{item.name}</span>
                          <span className="amount">{formatMoney(paid)}</span>
                        </li>
                      ))}
                      {expenses.map((expense) => (
                        <li key={expense.id}>
                          <button type="button" onClick={() => openExpense(expense)} className="flex min-h-12 w-full items-center justify-between gap-3 text-left">
                            <span className="min-w-0 wrap-anywhere">
                              {expense.note || `Dia ${dayNumber(expense.date)}`}
                            </span>
                            <span className="amount underline decoration-line underline-offset-4">{formatMoney(expense.cents)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="order-first grid grid-cols-[minmax(0,1fr)] gap-8 wide:order-none">
          <section>
            <h2 className="font-semibold">{savedTitle}</h2>
            <BigAmount cents={Math.abs(saved)} size={3} className={saved < 0 ? "text-tomato" : "text-green"} />
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
              <dt className="text-soft">Entrou</dt>
              <dd className="amount text-right font-semibold">{formatMoney(received)}</dd>
              <dt className="text-soft">Saiu</dt>
              <dd className="amount text-right font-semibold">{formatMoney(spent)}</dd>
            </dl>
          </section>
          {allowance > 0 && (
            <section className="grid gap-2">
              <h2 className="flex flex-wrap justify-between gap-x-3 font-semibold">
                Limite do dia a dia
                <span>
                  <span className="amount">{formatMoney(daily)}</span>{" "}
                  <span className="amount font-normal text-soft">de {formatMoney(allowance)}</span>
                </span>
              </h2>
              <Ribbon label="Gastos do dia a dia" value={daily} total={allowance} />
            </section>
          )}
        </div>
        {history.length > 1 && <SavingsChart history={history} />}
      </div>
    </Page>
  );
}
