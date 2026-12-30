import { X } from "lucide-react";
import { shortDate } from "../../domain/calendar";
import type { Goal } from "../../domain/household";
import { formatMoney } from "../../domain/money";

type Entry = Goal["contributions"][number];

type SavingsEntriesProps = {
  title: string;
  entries: Entry[];
  canRemove?: (entry: Entry) => boolean;
  onRemove: (id: string) => void;
};

export function SavingsEntries({ title, entries, canRemove = () => true, onRemove }: SavingsEntriesProps) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id} className="flex min-h-12 items-center justify-between border-b border-line last:border-0">
            <span className="text-soft">{shortDate(entry.date)}</span>
            <span className="flex items-center">
              <span className="amount font-semibold">{formatMoney(entry.cents)}</span>
              {canRemove(entry) && (
                <button
                  type="button"
                  aria-label={`Tirar ${formatMoney(entry.cents)} de ${shortDate(entry.date)}`}
                  onClick={() => onRemove(entry.id)}
                  className="pressable -mr-3 grid size-12 place-items-center rounded-full"
                >
                  <X aria-hidden size={20} />
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
