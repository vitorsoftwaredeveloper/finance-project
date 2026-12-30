import { useState } from "react";
import { type Month, today } from "../../domain/calendar";
import { contribute } from "../../domain/goals";
import { type Goal, amountIn } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { MoneyField } from "../../ui/fields";
import { kindOf, wording } from "./wording";

type ContributeDialogProps = { goal: Goal; month: Month; onClose: () => void };

export function ContributeDialog({ goal, month, onClose }: ContributeDialogProps) {
  const [cents, setCents] = useState<Cents | null>(amountIn(goal.monthly, month) || null);

  const text = wording[kindOf(goal)].add;

  function submit() {
    if (!cents) return;
    change(contribute(goal.id, today(), cents), `${goal.name}: ${text.done}`);
    onClose();
  }

  return (
    <Dialog title={goal.name} onClose={onClose}>
      <DialogForm submitLabel={text.submit} onSubmit={submit}>
        <MoneyField label={text.question} cents={cents} onChange={setCents} size="hero" required autoFocus />
      </DialogForm>
    </Dialog>
  );
}
