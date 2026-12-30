import { useState } from "react";
import { dayIn, monthOf, today } from "../../domain/calendar";
import { removeExpense, saveExpense } from "../../domain/changes";
import { type CategoryId, type Expense, newId } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change, useHousehold } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { categoryOptions } from "../../ui/categories";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Choice, InputField, MoneyField } from "../../ui/fields";

type ExpenseDialogProps = { expense: Expense | null; onClose: () => void };

export function ExpenseDialog({ expense, onClose }: ExpenseDialogProps) {
  const firstDate = dayIn(monthOf(useHousehold().startedOn), 1);
  const [cents, setCents] = useState<Cents | null>(expense?.cents ?? null);
  const [category, setCategory] = useState<CategoryId | null>(expense?.category ?? null);
  const [date, setDate] = useState(expense?.date ?? today());
  const [note, setNote] = useState(expense?.note ?? "");

  function submit() {
    if (cents === null || category === null) return;
    change(
      saveExpense({ id: expense?.id ?? newId(), cents, category, date, note: note.trim() }),
      expense ? "Gasto alterado" : "Gasto salvo",
    );
    onClose();
  }

  function remove({ id }: Expense) {
    change(removeExpense(id), "Gasto apagado");
    onClose();
  }

  return (
    <Dialog title={expense ? "Gasto" : "Lançar gasto"} onClose={onClose}>
      <DialogForm
        submitLabel="Salvar"
        onSubmit={submit}
        extra={
          expense && (
            <Button tone="danger" onClick={() => remove(expense)}>
              Apagar
            </Button>
          )
        }
      >
        <MoneyField label="Quanto foi?" cents={cents} onChange={setCents} size="hero" required autoFocus={!expense} />
        <Choice label="Em quê?" value={category} options={categoryOptions} onChange={setCategory} columns="grid-cols-3" />
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <InputField label="Quando?" type="date" required min={firstDate} max={today()} value={date} onChange={setDate} />
          <InputField label="Anotação (opcional)" value={note} onChange={setNote} maxLength={120} />
        </div>
      </DialogForm>
    </Dialog>
  );
}
