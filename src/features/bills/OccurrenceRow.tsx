import { Check } from "lucide-react";
import { type Day, dayNumber, monthName, monthOf } from "../../domain/calendar";
import { settle } from "../../domain/changes";
import { formatMoney } from "../../domain/money";
import { type Occurrence, installmentIn, isSkipped } from "../../domain/occurrences";
import { change } from "../../store/householdStore";

const wording = {
  in: { settled: "entrou", skipped: "Não entrou", late: "Era para entrar", action: "Marcar que entrou" },
  out: { settled: "paga", skipped: "Não teve", late: "Venceu", action: "Marcar como paga" },
};

function dueText(occurrence: Occurrence, today: Day) {
  const { due, settledOn, item, month } = occurrence;
  if (isSkipped(occurrence)) return `${wording[item.direction].skipped} em ${monthName(month)}`;
  if (due === today) return "Hoje";
  const day = monthOf(today) === month ? `dia ${dayNumber(due)}` : `${dayNumber(due)} de ${monthName(month)}`;
  if (settledOn || due > today) return day.charAt(0).toUpperCase() + day.slice(1);
  return `${wording[item.direction].late} ${day}`;
}

type OccurrenceRowProps = {
  occurrence: Occurrence;
  today: Day;
  onOpen: (occurrence: Occurrence) => void;
};

export function OccurrenceRow({ occurrence, today, onOpen }: OccurrenceRowProps) {
  const { item, cents, month, settledOn, due } = occurrence;
  const { settled, action } = wording[item.direction];
  const overdue = !settledOn && due < today && item.direction === "out";
  const details = [
    dueText(occurrence, today),
    item.schedule.kind === "installments" && `parcela ${installmentIn(item, month)} de ${item.schedule.count}`,
    item.schedule.kind === "yearly" && "uma vez por ano",
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-1 border-b border-line last:border-0">
      <button
        type="button"
        role="checkbox"
        aria-checked={settledOn !== null}
        aria-label={`${action}: ${item.name}`}
        onClick={() =>
          change(
            settle(occurrence, settledOn ? null : today),
            settledOn ? `${item.name}: desmarcada` : `${item.name}: ${settled}`,
          )
        }
        className="pressable -ml-2.5 grid size-12 shrink-0 place-items-center rounded-full"
      >
        <span
          className={`grid size-7 place-items-center rounded-full border-2 ${
            settledOn ? "border-green bg-green text-on-green" : overdue ? "border-tomato" : "border-soft"
          }`}
        >
          {settledOn && <Check aria-hidden size={18} strokeWidth={3} />}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onOpen(occurrence)}
        className="flex min-h-16 min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 py-2 text-left"
      >
        <span className="min-w-0 flex-1 basis-32">
          <span className={`block font-semibold wrap-anywhere ${settledOn ? "text-soft" : ""}`}>{item.name}</span>
          <span className={`block text-[0.95rem] ${overdue ? "font-semibold text-tomato" : "text-soft"}`}>
            {details.join(" · ")}
          </span>
        </span>
        <span className={`amount font-semibold ${settledOn ? "text-soft" : ""}`}>{formatMoney(cents)}</span>
      </button>
    </li>
  );
}
