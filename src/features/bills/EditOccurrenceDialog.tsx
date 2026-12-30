import { useState } from "react";
import { monthName } from "../../domain/calendar";
import { type OccurrenceEdit, editOccurrence, removeFrom } from "../../domain/changes";
import type { Cents } from "../../domain/money";
import type { Occurrence } from "../../domain/occurrences";
import { change } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { billCategoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Choice, InputField, MoneyField, SelectField } from "../../ui/fields";
import { DueDayField } from "./DueDayField";

type EditOccurrenceDialogProps = { occurrence: Occurrence; onClose: () => void };

export function EditOccurrenceDialog({ occurrence, onClose }: EditOccurrenceDialogProps) {
  const { item, month } = occurrence;
  const [name, setName] = useState(item.name);
  const [cents, setCents] = useState<Cents | null>(occurrence.cents);
  const [dueDay, setDueDay] = useState(String(item.dueDay));
  const [category, setCategory] = useState(item.category);
  const [scope, setScope] = useState<OccurrenceEdit["scope"]>("thisMonth");
  const repeats = item.schedule.kind !== "once";

  function submit() {
    if (cents === null) return;
    change(
      editOccurrence(occurrence, { name: name.trim(), cents, dueDay: Number(dueDay), category, scope }),
      `${name.trim()}: alterada`,
    );
    onClose();
  }

  function remove() {
    change(removeFrom(occurrence), `${item.name}: apagada`);
    onClose();
  }

  return (
    <Dialog title={item.name} onClose={onClose}>
      <DialogForm
        submitLabel="Salvar"
        onSubmit={submit}
        extra={
          <Button tone="danger" onClick={remove}>
            Apagar
          </Button>
        }
      >
        <div className="grid grid-cols-[3fr_2fr] items-end gap-3">
          <MoneyField label="Valor" cents={cents} onChange={setCents} required />
          <DueDayField label="Dia" value={dueDay} onChange={setDueDay} />
        </div>
        {repeats && cents !== occurrence.cents && (
          <Choice
            label="O novo valor vale"
            value={scope}
            options={[
              { value: "thisMonth", label: `Só em ${monthName(month)}` },
              { value: "fromNowOn", label: "Daqui para frente" },
            ]}
            onChange={setScope}
          />
        )}
        <InputField label="Nome" value={name} onChange={setName} required pattern=".*\S.*" maxLength={80} />
        {item.direction === "out" && (
          <SelectField label="Tipo" value={category} options={billCategoryOptions} onChange={setCategory} />
        )}
      </DialogForm>
    </Dialog>
  );
}
