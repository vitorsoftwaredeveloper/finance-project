import { Plus } from "lucide-react";
import { dayNumber, monthName } from "../../domain/calendar";
import { formatMoney } from "../../domain/money";
import type { Occurrence } from "../../domain/occurrences";
import { Button } from "../../ui/Button";

type YearlyBillsProps = {
  bills: Occurrence[];
  onOpen: (occurrence: Occurrence) => void;
  onAdd: () => void;
};

export function YearlyBills({ bills, onOpen, onAdd }: YearlyBillsProps) {
  return (
    <section className="grid gap-3">
      <h2 className="font-bold text-green">Uma vez por ano</h2>
      {bills.length > 0 && (
        <ul>
          {bills.map((occurrence) => (
            <li key={occurrence.key} className="border-b border-line last:border-0">
              <button
                type="button"
                onClick={() => onOpen(occurrence)}
                className="flex min-h-16 w-full flex-wrap items-center justify-between gap-x-3 py-2 text-left"
              >
                <span className="min-w-0 flex-1 basis-32">
                  <span className="block font-semibold wrap-anywhere">{occurrence.item.name}</span>
                  <span className="block text-[0.95rem] text-soft">
                    {dayNumber(occurrence.due)} de {monthName(occurrence.month)}
                  </span>
                </span>
                <span className="amount font-semibold">{formatMoney(occurrence.cents)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button tone="quiet" onClick={onAdd}>
        <Plus aria-hidden /> Adicionar gasto anual
      </Button>
    </section>
  );
}
