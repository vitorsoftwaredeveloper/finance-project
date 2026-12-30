import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { type Month, addMonths, monthOf } from "../../domain/calendar";
import type { PlannedItem, Schedule } from "../../domain/household";
import { type Occurrence, billsIn, incomesIn, pendingIncomesBefore, unpaidBillsBefore, unpaidBillsIn, yearlyBillsFrom } from "../../domain/occurrences";
import { formatMoney } from "../../domain/money";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { MonthPicker, Page } from "../../ui/Page";
import { Tabs } from "../../ui/Tabs";
import { AddItemDialog } from "./AddItemDialog";
import { EditOccurrenceDialog } from "./EditOccurrenceDialog";
import { OccurrenceRow } from "./OccurrenceRow";
import { YearlyBills } from "./YearlyBills";

type NewItem = { direction: PlannedItem["direction"]; repeats: Schedule["kind"] | null };
type View = "unpaid" | "paid" | "income";

const views: { value: View; label: string }[] = [
  { value: "unpaid", label: "A pagar" },
  { value: "paid", label: "Pagas" },
  { value: "income", label: "Entradas" },
];

const totalOf = (entries: Occurrence[]) => entries.reduce((total, { cents }) => total + cents, 0);
const isSettled = ({ settledOn }: Occurrence) => settledOn !== null;
const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`;

export function BillsPage() {
  const household = useHousehold();
  const today = useToday();
  const currentMonth = monthOf(today);
  const [chosenMonth, setMonth] = useState<Month | null>(null);
  const month = chosenMonth ?? currentMonth;
  const [search] = useSearchParams();
  const [view, setView] = useState<View>(search.get("ver") === "entradas" ? "income" : "unpaid");
  const [adding, setAdding] = useState<NewItem | null>(null);
  const [editing, setEditing] = useState<Occurrence | null>(null);

  const bills = billsIn(household, month);
  const entries = {
    unpaid: unpaidBillsIn(household, month),
    paid: bills.filter(isSettled),
    income: incomesIn(household, month),
  };
  const shown = entries[view];
  const pendingBefore = {
    unpaid: unpaidBillsBefore,
    paid: () => [],
    income: pendingIncomesBefore,
  };
  const fromBefore = month === currentMonth ? pendingBefore[view](household, month) : [];
  const captions = {
    unpaid: bills.length > 0 && shown.length === 0 ? "Tudo pago" : count(shown.length, "conta a pagar", "contas a pagar"),
    paid: count(shown.length, "conta paga", "contas pagas"),
    income: `${formatMoney(totalOf(entries.income.filter(isSettled)))} já entraram`,
  };

  const list = (occurrences: Occurrence[]) => (
    <ul>
      {occurrences.map((occurrence) => (
        <OccurrenceRow key={occurrence.key} occurrence={occurrence} today={today} onOpen={setEditing} />
      ))}
    </ul>
  );

  return (
    <Page
      title="Contas"
      aside={
        <MonthPicker
          month={month}
          min={monthOf(household.startedOn)}
          max={addMonths(currentMonth, 12)}
          onChange={setMonth}
        />
      }
    >
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
          <Tabs label="Mostrar" value={view} options={views} onChange={setView} />
          <div>
            <BigAmount cents={totalOf(shown)} size={2.75} />
            <p className="text-soft">{captions[view]}</p>
          </div>
          {shown.length > 0 && list(shown)}
          {fromBefore.length > 0 && (
            <section>
              <h2 className="flex flex-wrap justify-between gap-x-3 font-bold text-tomato">
                De meses anteriores <span className="amount">{formatMoney(totalOf(fromBefore))}</span>
              </h2>
              {list(fromBefore)}
            </section>
          )}
          <Button
            onClick={() =>
              setAdding(view === "income" ? { direction: "in", repeats: "monthly" } : { direction: "out", repeats: null })
            }
          >
            <Plus aria-hidden /> {view === "income" ? "Adicionar entrada" : "Adicionar conta"}
          </Button>
        </div>
        <YearlyBills
          bills={yearlyBillsFrom(household, currentMonth)}
          currentMonth={currentMonth}
          onOpen={setEditing}
          onAdd={() => setAdding({ direction: "out", repeats: "yearly" })}
        />
      </div>
      {adding && <AddItemDialog {...adding} month={month} onClose={() => setAdding(null)} />}
      {editing && <EditOccurrenceDialog occurrence={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
