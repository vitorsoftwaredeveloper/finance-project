import { type PlannedItem, type Schedule, limits } from "../../domain/household";
import { Choice, InputField, MonthField } from "../../ui/fields";
import type { RepetitionDraft } from "./repetitionDraft";

const kinds: { value: Schedule["kind"]; label: string }[] = [
  { value: "monthly", label: "Todo mês" },
  { value: "yearly", label: "Uma vez por ano" },
  { value: "installments", label: "Parcelada" },
  { value: "once", label: "Só uma vez" },
];

type RepetitionFieldsProps = {
  direction: PlannedItem["direction"];
  value: RepetitionDraft;
  onChange: (value: RepetitionDraft) => void;
};

export function RepetitionFields({ direction, value, onChange }: RepetitionFieldsProps) {
  const update = (changes: Partial<RepetitionDraft>) => onChange({ ...value, ...changes });
  return (
    <>
      <Choice
        label="Repete"
        value={value.kind}
        options={direction === "in" ? kinds.filter(({ value: kind }) => kind !== "installments") : kinds}
        onChange={(kind) => update({ kind })}
      />
      {value.kind === "yearly" && (
        <MonthField value={value.yearlyMonth} onChange={(yearlyMonth) => update({ yearlyMonth })} />
      )}
      {value.kind === "installments" && (
        <div className="grid grid-cols-2 items-end gap-3">
          <InputField label="Parcela atual" type="number" inputMode="numeric" min={1} max={value.installmentCount || limits.installments} required value={value.installment} onChange={(installment) => update({ installment })} />
          <InputField label="Total de parcelas" type="number" inputMode="numeric" min={1} max={limits.installments} required value={value.installmentCount} onChange={(installmentCount) => update({ installmentCount })} />
        </div>
      )}
    </>
  );
}
