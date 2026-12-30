import { useState } from "react";
import { type Month, monthOf, today } from "../../domain/calendar";
import { addItem } from "../../domain/itemChanges";
import type { CategoryId, PlannedItem } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { billCategoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { DayField, MoneyField, NameField, SelectField } from "../../ui/fields";
import { RepetitionFields } from "./RepetitionFields";
import { type RepetitionDraft, newRepetition, toRepetition } from "./repetitionDraft";
import { wording } from "./wording";

type AddItemDialogProps = { direction: PlannedItem["direction"]; month: Month; repeats: RepetitionDraft["kind"]; onClose: () => void };

export function AddItemDialog({ direction, month, repeats, onClose }: AddItemDialogProps) {
  const [name, setName] = useState("");
  const [cents, setCents] = useState<Cents | null>(null);
  const [dueDay, setDueDay] = useState("5");
  const [repetition, setRepetition] = useState(() => newRepetition(repeats, month));
  const [category, setCategory] = useState<CategoryId>("casa");
  const text = wording[direction].add;

  function submit() {
    const chosen = toRepetition(repetition);
    if (cents === null || chosen === null) return;
    change(
      addItem({
        name: name.trim(),
        direction,
        category,
        cents,
        dueDay: Number(dueDay),
        repetition: chosen,
        month,
        currentMonth: monthOf(today()),
      }),
      `${name.trim()}: adicionada`,
    );
    onClose();
  }

  return (
    <Dialog title={text.title} onClose={onClose}>
      <DialogForm submitLabel={text.submit} onSubmit={submit}>
        <NameField value={name} onChange={setName} placeholder={text.placeholder} />
        <div className="grid grid-cols-[3fr_2fr] items-end gap-3">
          <MoneyField label="Valor" cents={cents} onChange={setCents} required />
          <DayField label="Dia" description={text.day} value={dueDay} onChange={setDueDay} />
        </div>
        <RepetitionFields direction={direction} value={repetition} onChange={setRepetition} />
        {direction === "out" && (
          <SelectField label="Tipo" value={category} options={billCategoryOptions} onChange={setCategory} />
        )}
      </DialogForm>
    </Dialog>
  );
}
