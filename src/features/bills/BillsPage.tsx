import { Plus } from "lucide-react";
import { useState } from "react";
import { addMonths, monthOf, today as currentDay } from "../../domain/calendar";
import type { PlannedItem, Schedule } from "../../domain/household";
import { type Occurrence, billsIn, incomesIn, unpaidBillsUntil, yearlyBillsFrom } from "../../domain/occurrences";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { MonthPicker, Page } from "../../ui/Page";
import { AddItemDialog } from "./AddItemDialog";
import { EditOccurrenceDialog } from "./EditOccurrenceDialog";
import { OccurrenceRow } from "./OccurrenceRow";
import { YearlyBills } from "./YearlyBills";

type NewItem = { direction: PlannedItem["direction"]; repeats: Schedule["kind"] | null };

export function BillsPage() {
  const household = useHousehold();
  const today = currentDay();
  const currentMonth = monthOf(today);
  const [month, setMonth] = useState(currentMonth);
  const [adding, setAdding] = useState<NewItem | null>(null);
  const [editing, setEditing] = useState<Occurrence | null>(null);

  const unpaid = unpaidBillsUntil(household, month);
  const incomes = incomesIn(household, month);
  const groups = [
    { title: "Atrasadas", entries: unpaid.filter(({ due }) => due < today) },
    { title: "A pagar", entries: unpaid.filter(({ due }) => due >= today) },
    { title: "Pagas", entries: billsIn(household, month).filter(({ settledOn }) => settledOn) },
  ].filter(({ entries }) => entries.length > 0);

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
        <div className="grid gap-6">
          <div>
            <p className="font-semibold">{groups.length > 0 && unpaid.length === 0 ? "Tudo pago" : "Falta pagar"}</p>
            <BigAmount cents={unpaid.reduce((total, { cents }) => total + cents, 0)} />
          </div>
          {groups.map(({ title, entries }) => (
            <section key={title}>
              <h2 className={`font-bold ${title === "Atrasadas" ? "text-tomato" : "text-green"}`}>{title}</h2>
              <ul>
                {entries.map((occurrence) => (
                  <OccurrenceRow key={occurrence.key} occurrence={occurrence} today={today} onOpen={setEditing} />
                ))}
              </ul>
            </section>
          ))}
          <Button tone="quiet" onClick={() => setAdding({ direction: "out", repeats: null })}>
            <Plus aria-hidden /> Adicionar conta
          </Button>
        </div>
        <div className="grid gap-8">
          <YearlyBills
            bills={yearlyBillsFrom(household, currentMonth)}
            onOpen={setEditing}
            onAdd={() => setAdding({ direction: "out", repeats: "yearly" })}
          />
          <section className="grid gap-3">
            <h2 className="font-bold text-green">Entradas</h2>
            {incomes.length > 0 && (
              <ul>
                {incomes.map((occurrence) => (
                  <OccurrenceRow key={occurrence.key} occurrence={occurrence} today={today} onOpen={setEditing} />
                ))}
              </ul>
            )}
            <Button tone="quiet" onClick={() => setAdding({ direction: "in", repeats: "monthly" })}>
              <Plus aria-hidden /> Adicionar entrada
            </Button>
          </section>
        </div>
      </div>
      {adding && <AddItemDialog {...adding} month={month} onClose={() => setAdding(null)} />}
      {editing && <EditOccurrenceDialog occurrence={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
