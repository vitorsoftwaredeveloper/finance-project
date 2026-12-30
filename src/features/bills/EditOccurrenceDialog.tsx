import { useState } from "react";
import { monthName, monthOf, today } from "../../domain/calendar";
import { type OccurrenceEdit, editOccurrence, removeFrom, rescheduleItem, skip } from "../../domain/changes";
import type { Cents } from "../../domain/money";
import type { Occurrence } from "../../domain/occurrences";
import { change } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { billCategoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Choice, InputField, MoneyField, SelectField } from "../../ui/fields";
import { DueDayField } from "./DueDayField";
import { RepetitionFields } from "./RepetitionFields";
import { repetitionOf, sameRepetition, startMonthOf, toSchedule } from "./repetition";

type EditOccurrenceDialogProps = { occurrence: Occurrence; onClose: () => void };

export function EditOccurrenceDialog({ occurrence, onClose }: EditOccurrenceDialogProps) {
  const { item, month } = occurrence;
  const currentMonth = monthOf(today());
  const [name, setName] = useState(item.name);
  const [cents, setCents] = useState<Cents | null>(occurrence.cents);
  const [dueDay, setDueDay] = useState(String(item.dueDay));
  const [category, setCategory] = useState(item.category);
  const [scope, setScope] = useState<OccurrenceEdit["scope"]>("thisMonth");
  const [initialRepetition] = useState(() => repetitionOf(item, month));
  const [repetition, setRepetition] = useState(initialRepetition);
  const rescheduled = !sameRepetition(repetition, initialRepetition);
  const asksScope = !rescheduled && item.schedule.kind !== "once" && cents !== occurrence.cents;

  const keepsPayment = occurrence.settledOn !== null && item.schedule.kind !== "once";

  function submit() {
    const schedule = toSchedule(repetition);
    if (cents === null || schedule === null) return;
    const details = { name: name.trim(), cents, dueDay: Number(dueDay), category };
    change(
      rescheduled
        ? rescheduleItem(occurrence, {
            ...details,
            schedule,
            startMonth: startMonthOf(repetition, month, item.startMonth),
            validFrom: month < currentMonth ? month : currentMonth,
          })
        : editOccurrence(occurrence, { ...details, scope }),
      `${name.trim()}: alterada`,
    );
    onClose();
  }

  const canSkip = occurrence.settledOn === null && (item.schedule.kind === "monthly" || item.schedule.kind === "yearly");
  const skipText = `${item.direction === "in" ? "Não entrou" : "Não teve"} em ${monthName(month)}`;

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
          <DueDayField label="Dia" value={dueDay} onChange={setDueDay} />
        </div>
        {asksScope && (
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
        <InputField label="Nome" value={name} onChange={setName} required pattern=".*\S.*" maxLength={80} />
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
