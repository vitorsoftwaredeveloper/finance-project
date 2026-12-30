import { Plus } from "lucide-react";
import { useState } from "react";
import { type Month, addMonths, monthOf } from "../../domain/calendar";
import type { PlannedItem, Schedule } from "../../domain/household";
import { type Occurrence, billsIn, incomesIn, unpaidBillsBefore, unpaidBillsIn, yearlyBillsFrom } from "../../domain/occurrences";
import { useToday } from "../../store/clock";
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
  const today = useToday();
  const currentMonth = monthOf(today);
  const [chosenMonth, setMonth] = useState<Month | null>(null);
  const month = chosenMonth ?? currentMonth;
  const [adding, setAdding] = useState<NewItem | null>(null);
  const [editing, setEditing] = useState<Occurrence | null>(null);

  const unpaid = unpaidBillsIn(household, month);
  const incomes = incomesIn(household, month);
  const groups = [
    { title: "De meses anteriores", late: true, entries: month === currentMonth ? unpaidBillsBefore(household, month) : [] },
    { title: "Atrasadas", late: true, entries: unpaid.filter(({ due }) => due < today) },
    { title: "A pagar", late: false, entries: unpaid.filter(({ due }) => due >= today) },
    { title: "Pagas", late: false, entries: billsIn(household, month).filter(({ settledOn }) => settledOn) },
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
            <p className="font-semibold">{groups.length > 0 && groups.every(({ title }) => title === "Pagas") ? "Tudo pago" : "Falta pagar"}</p>
            <BigAmount cents={unpaid.reduce((total, { cents }) => total + cents, 0)} />
          </div>
          {groups.map(({ title, late, entries }) => (
            <section key={title}>
              <h2 className={`font-bold ${late ? "text-tomato" : "text-green"}`}>{title}</h2>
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
