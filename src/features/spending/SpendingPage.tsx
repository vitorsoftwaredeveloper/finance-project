import { useState } from "react";
import { type Month, addMonths, dayNumber, monthName, monthOf } from "../../domain/calendar";
import { type Cents, formatMoney } from "../../domain/money";
import { monthPlan, monthResult, savingsHistory, spendingByCategory } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Card } from "../../ui/Card";
import { categories } from "../../ui/categories";
import { MonthPicker, Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { ExpandableRow } from "../../ui/Row";
import { useExpenseEditor } from "../shell/Shell";
import { SavingsChart } from "./SavingsChart";

const historyLength = 6;

function comparison(cents: Cents, previous: Cents, month: string) {
  const difference = cents - previous;
  if (difference === 0) return `Igual a ${month}`;
  return `${formatMoney(Math.abs(difference))} a ${difference > 0 ? "mais" : "menos"} que ${month}`;
}

function share(cents: Cents, total: Cents) {
  const percent = Math.round((cents / total) * 100);
  return percent === 0 ? "Menos de 1%" : `${percent}%`;
}

export function SpendingPage() {
  const household = useHousehold();
  const { openExpense } = useExpenseEditor();
  const currentMonth = monthOf(useToday());
  const firstMonth = monthOf(household.startedOn);
  const [chosenMonth, setMonth] = useState<Month | null>(null);
  const month = chosenMonth ?? currentMonth;

  const isCurrent = month === currentMonth;
  const { received, daily, spent, contributed, withdrawn, left } = monthResult(household, month);
  const allowance = monthPlan(household, month).daily;
  const ranking = spendingByCategory(household, month);
  const previousMonth = addMonths(month, -1);
  const comparable = previousMonth >= firstMonth && month < currentMonth;
  const previous = new Map(
    spendingByCategory(household, previousMonth).map(({ category, cents }) => [category, cents]),
  );
  const history = savingsHistory(household, month, historyLength);

  return (
    <Page title="Resumo" aside={<MonthPicker month={month} min={firstMonth} max={currentMonth} onChange={setMonth} />}>
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
          <Card>
            <h2 className="text-lg font-bold">{isCurrent ? "Já saíram" : "Saíram"}</h2>
            <BigAmount cents={spent} size={3.25} />
            <p className="text-soft">
              Entraram <span className="amount font-semibold text-ink">{formatMoney(received)}</span>
              {isCurrent && " até agora"}
            </p>
            {contributed > 0 && (
              <p className="text-soft">
                Guardei e investi <span className="amount font-semibold text-ink">{formatMoney(contributed)}</span>
              </p>
            )}
            {withdrawn > 0 && (
              <p className="text-soft">
                Tirei do guardado <span className="amount font-semibold text-ink">{formatMoney(withdrawn)}</span>
              </p>
            )}
            <p className={left < 0 ? "font-semibold text-tomato" : "text-soft"}>
              {left < 0 ? "Faltaram" : "Sobraram"}{" "}
              <span className={`amount font-semibold ${left < 0 ? "" : "text-ink"}`}>{formatMoney(Math.abs(left))}</span>
            </p>
          </Card>
          <section>
            <h2 className="text-lg font-bold">Para onde foi</h2>
            {ranking.length === 0 && <p className="text-soft">Nenhum gasto em {monthName(month)}.</p>}
            <ul>
              {ranking.map(({ category, cents, bills, expenses }) => (
                <ExpandableRow
                  key={category}
                  title={categories[category].label}
                  Icon={categories[category].Icon}
                  detail={
                    <>
                      {share(cents, spent)} do que saiu
                      {comparable && (
                        <span className="block">{comparison(cents, previous.get(category) ?? 0, monthName(previousMonth))}</span>
                      )}
                    </>
                  }
                  value={formatMoney(cents)}
                >
                  <ul className="pr-8 pb-3 pl-9">
                    {bills.map(({ key, item, cents: paid }) => (
                      <li key={key} className="flex min-h-12 items-center justify-between gap-3">
                        <span className="min-w-0 wrap-anywhere">{item.name}</span>
                        <span className="amount">{formatMoney(paid)}</span>
                      </li>
                    ))}
                    {expenses.map((expense) => (
                      <li key={expense.id}>
                        <button type="button" onClick={() => openExpense(expense)} className="flex min-h-12 w-full items-center justify-between gap-3 text-left">
                          <span className="min-w-0 wrap-anywhere">{expense.note || `Dia ${dayNumber(expense.date)}`}</span>
                          <span className="amount underline decoration-line underline-offset-4">{formatMoney(expense.cents)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </ExpandableRow>
              ))}
            </ul>
          </section>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
          {allowance > 0 && (
            <section className="grid gap-3">
              <h2 className="text-lg font-bold">Dia a dia</h2>
              <Ribbon label="Gastos do dia a dia" value={daily} total={allowance} />
              <p className="text-soft">
                <span className="amount font-semibold text-ink">{formatMoney(daily)}</span> de{" "}
                <span className="amount">{formatMoney(allowance)}</span>
              </p>
              {daily > allowance && <p className="font-semibold text-tomato">Passou {formatMoney(daily - allowance)}</p>}
              {isCurrent && daily < allowance && (
                <p className="text-soft">
                  Ainda cabem <span className="amount font-semibold text-ink">{formatMoney(allowance - daily)}</span> este mês
                </p>
              )}
            </section>
          )}
          {history.length > 1 && <SavingsChart history={history} />}
        </div>
      </div>
    </Page>
  );
}
