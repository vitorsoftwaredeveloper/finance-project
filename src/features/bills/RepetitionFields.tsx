import type { PlannedItem, Schedule } from "../../domain/household";
import { Choice, InputField, SelectField } from "../../ui/fields";
import { monthOptions } from "./monthOptions";
import type { Repetition } from "./repetition";

const kinds: { value: Schedule["kind"]; label: string }[] = [
  { value: "monthly", label: "Todo mês" },
  { value: "yearly", label: "Uma vez por ano" },
  { value: "installments", label: "Parcelada" },
  { value: "once", label: "Só uma vez" },
];

type RepetitionFieldsProps = {
  direction: PlannedItem["direction"];
  value: Repetition;
  onChange: (value: Repetition) => void;
};

export function RepetitionFields({ direction, value, onChange }: RepetitionFieldsProps) {
  const update = (changes: Partial<Repetition>) => onChange({ ...value, ...changes });
  return (
    <>
      <Choice
        label="Repete"
        value={value.kind}
        options={direction === "in" ? kinds.filter(({ value: kind }) => kind !== "installments") : kinds}
        onChange={(kind) => update({ kind })}
      />
      {value.kind === "yearly" && (
        <SelectField label="Mês" value={value.yearlyMonth} options={monthOptions} onChange={(yearlyMonth) => update({ yearlyMonth })} />
      )}
      {value.kind === "installments" && (
        <div className="grid grid-cols-2 items-end gap-3">
          <InputField label="Parcela atual" type="number" inputMode="numeric" min={1} max={value.installmentCount || 600} required value={value.installment} onChange={(installment) => update({ installment })} />
          <InputField label="Total de parcelas" type="number" inputMode="numeric" min={1} max={600} required value={value.installmentCount} onChange={(installmentCount) => update({ installmentCount })} />
        </div>
      )}
    </>
  );
}
