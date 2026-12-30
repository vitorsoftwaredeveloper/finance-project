import { useState } from "react";
import { type Month, monthOf, today } from "../../domain/calendar";
import { addItem } from "../../domain/changes";
import type { CategoryId, PlannedItem } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { billCategoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { InputField, MoneyField, SelectField } from "../../ui/fields";
import { DueDayField } from "./DueDayField";
import { RepetitionFields } from "./RepetitionFields";
import { type Repetition, newRepetition, startMonthOf, toSchedule } from "./repetition";

const wording = {
  in: { title: "Nova entrada", placeholder: "Salário", day: "Dia em que entra", submit: "Adicionar entrada" },
  out: { title: "Nova conta", placeholder: "Luz", day: "Dia do vencimento", submit: "Adicionar conta" },
};

type AddItemDialogProps = { direction: PlannedItem["direction"]; month: Month; repeats: Repetition["kind"]; onClose: () => void };

export function AddItemDialog({ direction, month, repeats, onClose }: AddItemDialogProps) {
  const [name, setName] = useState("");
  const [cents, setCents] = useState<Cents | null>(null);
  const [dueDay, setDueDay] = useState("5");
  const [repetition, setRepetition] = useState(() => newRepetition(repeats, month));
  const [category, setCategory] = useState<CategoryId>("casa");
  const currentMonth = monthOf(today());
  const text = wording[direction];

  function submit() {
    const schedule = toSchedule(repetition);
    if (cents === null || schedule === null) return;
    change(
      addItem({
        name: name.trim(),
        direction,
        category,
        cents,
        dueDay: Number(dueDay),
        schedule,
        startMonth: startMonthOf(repetition, month, repetition.kind === "yearly" && currentMonth < month ? currentMonth : month),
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
        <RepetitionFields direction={direction} value={repetition} onChange={setRepetition} />
        {direction === "out" && (
          <SelectField label="Tipo" value={category} options={billCategoryOptions} onChange={setCategory} />
        )}
      </DialogForm>
    </Dialog>
  );
}
