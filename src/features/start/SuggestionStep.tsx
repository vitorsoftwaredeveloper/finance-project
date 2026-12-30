import { Plus } from "lucide-react";
import { Button } from "../../ui/Button";
import { DayField, MoneyField, MonthField, NameField } from "../../ui/fields";
import type { DraftBill } from "./answers";

type SuggestionStepProps = {
  bills: DraftBill[];
  onChange: (bills: DraftBill[]) => void;
  createCustom: () => DraftBill;
};

export function SuggestionStep({ bills, onChange, createCustom }: SuggestionStepProps) {
  const update = (id: string, changes: Partial<DraftBill>) =>
    onChange(bills.map((bill) => (bill.id === id ? { ...bill, ...changes } : bill)));

  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {bills.map(({ id, name, selected, custom, cents, dueDay, repetition }) => (
          <li key={id} className={`rounded-xl border ${selected ? "border-green bg-surface" : "border-line"}`}>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 font-semibold">
              <input
                type="checkbox"
                checked={selected}
                onChange={(event) => update(id, { selected: event.target.checked })}
                className="size-6 accent-green"
              />
              {name || "Outra"}
            </label>
            {selected && (
              <div className="grid grid-cols-[3fr_2fr] items-end gap-3 px-4 pb-4">
                {custom && (
                  <div className="col-span-2">
                    <NameField value={name} onChange={(value) => update(id, { name: value })} />
                  </div>
                )}
                <MoneyField label="Valor" cents={cents} onChange={(value) => update(id, { cents: value })} required />
                <DayField label="Dia" value={dueDay} onChange={(value) => update(id, { dueDay: value })} />
                {repetition.kind === "yearly" && (
                  <div className="col-span-2">
                    <MonthField
                      value={String(repetition.monthNumber)}
                      onChange={(value) => update(id, { repetition: { kind: "yearly", monthNumber: Number(value) } })}
                    />
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Button tone="quiet" onClick={() => onChange([...bills, createCustom()])}>
        <Plus aria-hidden /> Outra
      </Button>
    </div>
  );
}
