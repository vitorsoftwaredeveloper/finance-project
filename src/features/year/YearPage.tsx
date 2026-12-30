import { ChevronDown, TriangleAlert } from "lucide-react";
import { monthName, monthOf, monthTitle } from "../../domain/calendar";
import { formatMoney } from "../../domain/money";
import { billsIn } from "../../domain/occurrences";
import { type YearMonth, yearAhead } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { Page } from "../../ui/Page";

const outlookLabels: Record<YearMonth["outlook"], string | null> = {
  tight: "Aperta",
  attention: "Pouca folga",
  calm: null,
};

function headline(year: YearMonth[]) {
  const tight = year.find(({ outlook }) => outlook === "tight");
  if (!tight) return "Nenhum mês aperta";
  return `${monthName(tight.month)}: faltam ${formatMoney(tight.needed - tight.income)}`;
}

export function YearPage() {
  const household = useHousehold();
  const year = yearAhead(household, monthOf(useToday()));
  const scale = Math.max(1, ...year.flatMap(({ income, needed }) => [income, needed]));
  const hasIncome = year.some(({ income }) => income > 0);

  return (
    <Page title="Ano">
      <p className="text-3xl font-bold text-balance text-green wrap-anywhere first-letter:uppercase">
        {hasIncome ? headline(year) : "Adicione uma entrada em Contas"}
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-soft">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-6 rounded-sm bg-green" /> Precisa
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-5 w-1 rounded-sm bg-ink" /> Entra
        </span>
      </div>
      <ol className="border-t border-line">
        {year.map(({ month, opening, overdue, income, needed, closing, outlook }) => {
          const label = outlookLabels[outlook];
          const tight = outlook === "tight";
          const special = billsIn(household, month).filter(({ item }) => item.schedule.kind !== "monthly");
          return (
            <li key={month} className="border-b border-line">
              <details className="group">
                <summary className="grid list-none grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-2 py-4 wide:grid-cols-[14rem_1fr_9rem_1.5rem] [&::-webkit-details-marker]:hidden">
                  <span className="flex flex-wrap items-center gap-x-2">
                    <span className="font-semibold">{monthTitle(month)}</span>
                    {label && (
                      <span className={`flex items-center gap-1 text-[0.95rem] ${tight ? "font-bold text-tomato" : "text-soft"}`}>
                        {tight && <TriangleAlert aria-hidden size={18} />}
                        {label}
                      </span>
                    )}
                  </span>
                  <span className={`amount text-right font-bold wide:order-3 ${tight ? "text-tomato" : ""}`}>{formatMoney(needed)}</span>
                  <ChevronDown aria-hidden className="text-soft transition-transform duration-150 group-open:rotate-180 wide:order-4" />
                  <span aria-hidden className="relative col-span-3 h-3 rounded-sm bg-track wide:order-2 wide:col-span-1">
                    <span className={`block h-full rounded-sm ${tight ? "bg-tomato" : "bg-green"}`} style={{ width: `${(needed / scale) * 100}%` }} />
                    <span className="absolute -inset-y-1 w-1 -translate-x-full rounded-sm bg-ink ring-2 ring-paper" style={{ left: `${(income / scale) * 100}%` }} />
                  </span>
                </summary>
                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 pb-5 wide:max-w-md">
                  <dt className="text-soft">Tinha antes</dt>
                  <dd className="amount text-right">{formatMoney(opening)}</dd>
                  <dt className="text-soft">Entra</dt>
                  <dd className="amount text-right">{formatMoney(income)}</dd>
                  {overdue > 0 && (
                    <>
                      <dt className="text-soft">Contas atrasadas</dt>
                      <dd className="amount text-right">{formatMoney(-overdue)}</dd>
                    </>
                  )}
                  <dt className="text-soft">Precisa</dt>
                  <dd className="amount text-right">{formatMoney(-needed)}</dd>
                  {special.map(({ key, item, cents }) => (
                    <div key={key} className="col-span-2 flex justify-between gap-4 pl-4 text-[0.95rem]">
                      <dt className="min-w-0 wrap-anywhere text-soft">Inclui {item.name}</dt>
                      <dd className="amount">{formatMoney(cents)}</dd>
                    </div>
                  ))}
                  <dt className="font-semibold">Deve sobrar no banco</dt>
                  <dd className={`amount text-right font-bold ${closing < 0 ? "text-tomato" : ""}`}>{formatMoney(closing)}</dd>
                </dl>
              </details>
            </li>
          );
        })}
      </ol>
    </Page>
  );
}
