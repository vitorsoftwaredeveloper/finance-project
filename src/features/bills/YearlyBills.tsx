import { type Month, dayAndMonthFrom } from "../../domain/calendar";
import { formatMoney } from "../../domain/money";
import type { Occurrence } from "../../domain/occurrences";
import { ButtonRow } from "../../ui/Row";

type YearlyBillsProps = {
  bills: Occurrence[];
  currentMonth: Month;
  onOpen: (occurrence: Occurrence) => void;
  onAdd: () => void;
};

export function YearlyBills({ bills, currentMonth, onOpen, onAdd }: YearlyBillsProps) {
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Uma vez por ano</h2>
        <button
          type="button"
          onClick={onAdd}
          aria-label="Adicionar gasto anual"
          className="-mr-2 min-h-12 px-2 font-semibold text-green underline underline-offset-4"
        >
          Adicionar
        </button>
      </div>
      {bills.length === 0 && <p className="text-soft">IPVA, seguro, matrícula.</p>}
      <ul>
        {bills.map((occurrence) => (
          <ButtonRow
            key={occurrence.key}
            title={occurrence.item.name}
            detail={dayAndMonthFrom(currentMonth, occurrence.due)}
            value={formatMoney(occurrence.cents)}
            onClick={() => onOpen(occurrence)}
          />
        ))}
      </ul>
    </section>
  );
}
