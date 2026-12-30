import { useState } from "react";
import { monthName, monthOf, today } from "../../domain/calendar";
import { type OccurrenceEdit, editOccurrence, removeFrom, rescheduleItem, skip } from "../../domain/itemChanges";
import type { Cents } from "../../domain/money";
import { type Occurrence, expectedCents, isPending, isSettled, isSkipped } from "../../domain/occurrences";
import { canPause, repeats } from "../../domain/schedule";
import { change } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { billCategoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Choice, DayField, MoneyField, NameField, SelectField } from "../../ui/fields";
import { RepetitionFields } from "./RepetitionFields";
import { repetitionOf, sameRepetition, toRepetition } from "./repetitionDraft";
import { skippedText } from "./wording";

type EditOccurrenceDialogProps = { occurrence: Occurrence; onClose: () => void };

export function EditOccurrenceDialog({ occurrence, onClose }: EditOccurrenceDialogProps) {
  const { item, month } = occurrence;
  const currentMonth = monthOf(today());
  const [name, setName] = useState(item.name);
  const [cents, setCents] = useState<Cents | null>(expectedCents(occurrence));
  const [dueDay, setDueDay] = useState(String(item.dueDay));
  const [category, setCategory] = useState(item.category);
  const [scope, setScope] = useState<OccurrenceEdit["scope"]>("thisMonth");
  const [initialRepetition] = useState(() => repetitionOf(item, month));
  const [repetition, setRepetition] = useState(initialRepetition);
  const rescheduled = !sameRepetition(repetition, initialRepetition);
  const asksScope = !rescheduled && repeats(item) && cents !== expectedCents(occurrence);
  const skipped = isSkipped(occurrence);

  const keepsPayment = isSettled(occurrence) && repeats(item);

  function submit() {
    const chosen = toRepetition(repetition);
    if (cents === null || chosen === null) return;
    const details = { name: name.trim(), cents, dueDay: Number(dueDay), category };
    change(
      rescheduled
        ? rescheduleItem(occurrence, { ...details, repetition: chosen, currentMonth })
        : editOccurrence(occurrence, { ...details, scope }),
      `${name.trim()}: alterada`,
    );
    onClose();
  }

  const canSkip = isPending(occurrence) && canPause(item);
  const skipText = skippedText(item.direction, month, currentMonth);

  function skipMonth() {
    change(skip(occurrence, today()), `${item.name}: ${skipText.toLowerCase()}`);
    onClose();
  }

  function remove() {
    change(removeFrom(occurrence), `${item.name}: ${keepsPayment ? "não repete mais" : "apagada"}`);
    onClose();
  }

  return (
    <Dialog title={item.name} onClose={onClose}>
      <DialogForm
        submitLabel="Salvar"
        onSubmit={submit}
        extra={
          <Button tone="danger" onClick={remove}>
            {keepsPayment ? "Parar de repetir" : "Apagar"}
          </Button>
        }
      >
        <div className="grid grid-cols-[3fr_2fr] items-end gap-3">
          <MoneyField label="Valor" cents={cents} onChange={setCents} required />
          <DayField label="Dia" value={dueDay} onChange={setDueDay} />
        </div>
        {asksScope && skipped && <p className="text-soft">{skippedText(item.direction, month, currentMonth)}. O novo valor vale daqui para frente.</p>}
        {asksScope && !skipped && (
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
        <RepetitionFields direction={item.direction} value={repetition} onChange={setRepetition} />
        <NameField value={name} onChange={setName} />
        {item.direction === "out" && (
          <SelectField label="Tipo" value={category} options={billCategoryOptions} onChange={setCategory} />
        )}
        {canSkip && (
          <Button tone="quiet" onClick={skipMonth}>
            {skipText}
          </Button>
        )}
      </DialogForm>
    </Dialog>
  );
}
