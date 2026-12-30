import { useState } from "react";
import { type Month, addMonths, monthNumber } from "../../domain/calendar";
import { addItem } from "../../domain/changes";
import type { CategoryId, PlannedItem, Schedule } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { billCategoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Choice, InputField, MoneyField, SelectField } from "../../ui/fields";
import { DueDayField } from "./DueDayField";
import { monthOptions } from "./monthOptions";

type Repetition = Schedule["kind"];

const repetitions: { value: Repetition; label: string }[] = [
  { value: "monthly", label: "Todo mês" },
  { value: "yearly", label: "Todo ano" },
  { value: "installments", label: "Parcelada" },
  { value: "once", label: "Só uma vez" },
];

const wording = {
  in: { title: "Nova entrada", placeholder: "Salário", day: "Dia em que entra", submit: "Adicionar entrada" },
  out: { title: "Nova conta", placeholder: "Luz", day: "Dia do vencimento", submit: "Adicionar conta" },
};

type AddItemDialogProps = { direction: PlannedItem["direction"]; month: Month; onClose: () => void };

export function AddItemDialog({ direction, month, onClose }: AddItemDialogProps) {
  const [name, setName] = useState("");
  const [cents, setCents] = useState<Cents | null>(null);
  const [dueDay, setDueDay] = useState("5");
  const [repetition, setRepetition] = useState<Repetition>("monthly");
  const [yearlyMonth, setYearlyMonth] = useState(String(monthNumber(month)));
  const [installment, setInstallment] = useState("1");
  const [installmentCount, setInstallmentCount] = useState("");
  const [category, setCategory] = useState<CategoryId>("casa");
  const text = wording[direction];

  const schedules: Record<Repetition, () => Schedule> = {
    monthly: () => ({ kind: "monthly" }),
    yearly: () => ({ kind: "yearly", monthNumber: Number(yearlyMonth) }),
    installments: () => ({ kind: "installments", count: Number(installmentCount) }),
    once: () => ({ kind: "once" }),
  };

  function submit() {
    if (cents === null) return;
    change(
      addItem({
        name: name.trim(),
        direction,
        category,
        cents,
        dueDay: Number(dueDay),
        schedule: schedules[repetition](),
        startMonth: repetition === "installments" ? addMonths(month, 1 - Number(installment)) : month,
      }),
      `${name.trim()}: adicionada`,
    );
    onClose();
  }

  return (
    <Dialog title={text.title} onClose={onClose}>
      <DialogForm submitLabel={text.submit} onSubmit={submit}>
        <InputField label="Nome" value={name} onChange={setName} placeholder={text.placeholder} required pattern=".*\S.*" maxLength={80} />
        <div className="grid grid-cols-[3fr_2fr] items-end gap-3">
          <MoneyField label="Valor" cents={cents} onChange={setCents} required />
          <DueDayField label="Dia" description={text.day} value={dueDay} onChange={setDueDay} />
        </div>
        <Choice
          label="Repete"
          value={repetition}
          options={direction === "in" ? repetitions.filter(({ value }) => value !== "installments") : repetitions}
          onChange={setRepetition}
        />
        {repetition === "yearly" && (
          <SelectField label="Mês" value={yearlyMonth} options={monthOptions} onChange={setYearlyMonth} />
        )}
        {repetition === "installments" && (
          <div className="grid grid-cols-2 items-end gap-3">
            <InputField label="Parcela atual" type="number" inputMode="numeric" min={1} max={installmentCount || 600} required value={installment} onChange={setInstallment} />
            <InputField label="Total de parcelas" type="number" inputMode="numeric" min={1} max={600} required value={installmentCount} onChange={setInstallmentCount} />
          </div>
        )}
        {direction === "out" && (
          <SelectField label="Tipo" value={category} options={billCategoryOptions} onChange={setCategory} />
        )}
      </DialogForm>
    </Dialog>
  );
}
