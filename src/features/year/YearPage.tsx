import { ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";
import { type Month, dayAndMonthFrom, monthName, monthNameFrom, monthOf, monthTitle, shortMonthName } from "../../domain/calendar";
import { type Cents, formatMoney } from "../../domain/money";
import { billsIn, isSkipped } from "../../domain/occurrences";
import { type YearMonth, yearAhead } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { Page } from "../../ui/Page";

const namedMonths = 2;

function headline(year: YearMonth[], currentMonth: Month) {
  const tight = year.filter(({ outlook }) => outlook === "tight").map(({ month }) => monthNameFrom(currentMonth, month));
  if (tight.length === 0) return "Nenhum mês aperta";
  if (tight.length > namedMonths) return `${tight.length} meses apertam`;
  return `${tight.join(" e ")} ${tight.length === 1 ? "aperta" : "apertam"}`;
}

const signed = (cents: Cents) => `${cents > 0 ? "+" : ""}${formatMoney(cents)}`;

type MonthDetailsProps = { entry: YearMonth; special: { key: string; name: string; cents: Cents }[] };

function MonthDetails({ entry, special }: MonthDetailsProps) {
  const { opening, overdue, pendingIncome, beyondPlan, withdrawn, income, needed, closing, outlook } = entry;
  const line = (key: string, label: string, cents: Cents) => (cents === 0 ? [] : [{ key, label, cents, included: false }]);
  const lines = [
    { key: "opening", label: "Tinha antes", cents: opening, included: false },
    { key: "income", label: "Entra", cents: income, included: false },
    ...line("pendingIncome", "Entradas sem marcar", pendingIncome),
    ...line("withdrawn", "Tirou do guardado", withdrawn),
    ...line("overdue", "Contas atrasadas", -overdue),
    { key: "needed", label: "Precisa", cents: -needed, included: false },
    ...special.map(({ key, name, cents }) => ({ key, label: `inclui ${name}`, cents, included: true })),
    ...line("beyondPlan", "Passou do planejado", -beyondPlan),
  ];
  return (
    <>
      <dl className="grid gap-2 rounded-xl bg-mint p-4">
        {lines.map(({ key, label, cents, included }) => (
          <div key={key} className={`flex flex-wrap justify-between gap-x-4 ${included ? "pl-4 text-soft" : ""}`}>
            <dt className="min-w-0 text-soft wrap-anywhere">{label}</dt>
            <dd className="amount">{formatMoney(cents)}</dd>
          </div>
        ))}
        <div className="flex flex-wrap justify-between gap-x-4 border-t-2 border-ink pt-2 font-bold">
          <dt>Deve sobrar no banco</dt>
          <dd className={`amount ${closing < 0 ? "text-tomato" : ""}`}>{formatMoney(closing)}</dd>
        </div>
      </dl>
      {outlook === "attention" && <p className="pt-2 text-soft">Sobra menos do que a sua folga para imprevistos.</p>}
    </>
  );
}

export function YearPage() {
  const household = useHousehold();
  const currentMonth = monthOf(useToday());
  const [open, setOpen] = useState<Month | null>(null);
  const year = yearAhead(household, currentMonth);
  const hasIncome = year.some(({ income }) => income > 0);
  const thisYear = currentMonth.slice(0, 4);
  const unusual = year
    .flatMap(({ month }) => billsIn(household, month))
    .filter((bill) => !isSkipped(bill))
    .filter(({ item }) => item.schedule.kind === "yearly" || item.schedule.kind === "once");

  const longName = (month: Month) => (month.startsWith(thisYear) ? monthName(month) : monthTitle(month));
  const shortName = (month: Month) => `${shortMonthName(month)}${month.startsWith(thisYear) ? "" : `/${month.slice(2, 4)}`}`;
  const amountCell = "amount whitespace-normal wrap-anywhere border-t border-line py-1 pl-2 text-right";

  return (
    <Page title="Ano">
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <h2 className="text-3xl font-bold text-balance wrap-anywhere first-letter:uppercase">
            {hasIncome ? headline(year, currentMonth) : "Adicione uma entrada em Contas"}
          </h2>
          <table className="w-full text-[0.95rem]">
            <thead>
              <tr className="text-right text-soft [&>th]:py-2 [&>th]:pl-2 [&>th]:font-semibold">
                <th scope="col" className="pl-0! text-left">
                  Mês
                </th>
                <th scope="col" className="hidden sm:table-cell">
                  Entra
                </th>
                <th scope="col" className="max-[22rem]:hidden">
                  Precisa
                </th>
                <th scope="col">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {year.map((entry) => {
                const { month, income, needed, result } = entry;
                const isOpen = open === month;
                return (
                  <Fragment key={month}>
                    <tr>
                      <th scope="row" className="border-t border-line text-left font-semibold">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpen(isOpen ? null : month)}
                          className="flex min-h-12 w-full items-center gap-1 text-left first-letter:uppercase"
                        >
                          <span className="hidden first-letter:uppercase sm:inline-block">{longName(month)}</span>
                          <span className="inline-block first-letter:uppercase sm:hidden">{shortName(month)}</span>
                          <ChevronDown aria-hidden size={18} className={`shrink-0 text-soft transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`} />
                        </button>
                      </th>
                      <td className={`${amountCell} hidden sm:table-cell`}>{formatMoney(income)}</td>
                      <td className={`${amountCell} max-[22rem]:hidden`}>{formatMoney(needed)}</td>
                      <td className={`${amountCell} font-bold ${result < 0 ? "text-tomato" : "text-green"}`}>{signed(result)}</td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={4} className="pb-4">
                          <MonthDetails
                            entry={entry}
                            special={billsIn(household, month)
                              .filter((bill) => bill.item.schedule.kind !== "monthly" && !isSkipped(bill))
                              .map(({ key, item, cents }) => ({ key, name: item.name, cents }))}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {unusual.length > 0 && (
          <section>
            <h2 className="text-lg font-bold">Fora do comum</h2>
            <ul>
              {unusual.map(({ key, item, due, cents }) => (
                <li key={key} className="flex min-h-16 flex-wrap items-center justify-between gap-x-3 border-b border-line py-2 last:border-0">
                  <span className="min-w-0 flex-1 basis-32">
                    <span className="block font-semibold wrap-anywhere">{item.name}</span>
                    <span className="block text-[0.95rem] text-soft">{dayAndMonthFrom(currentMonth, due)}</span>
                  </span>
                  <span className="amount font-semibold">{formatMoney(cents)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Page>
  );
}
