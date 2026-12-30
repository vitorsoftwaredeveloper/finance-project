import { useState } from "react";
import { today } from "../../domain/calendar";
import { savedInGoal, withdraw } from "../../domain/goals";
import type { Goal } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { MoneyField } from "../../ui/fields";
import { kindOf, wording } from "./wording";

type WithdrawDialogProps = { goal: Goal; onClose: () => void };

export function WithdrawDialog({ goal, onClose }: WithdrawDialogProps) {
  const available = savedInGoal(goal);
  const [cents, setCents] = useState<Cents | null>(available);

  const text = wording[kindOf(goal)].take;

  function submit() {
    if (!cents || cents > available) return;
    change(withdraw(goal.id, today(), cents), `${goal.name}: ${text.done}`);
    onClose();
  }

  return (
    <Dialog title={goal.name} onClose={onClose}>
      <DialogForm submitLabel={text.submit} onSubmit={submit}>
        <MoneyField label={text.question} cents={cents} onChange={setCents} size="hero" required max={available} autoFocus />
        <p className="text-soft">O dinheiro volta para o saldo do mês. Se já gastou, lance também em Gastei.</p>
      </DialogForm>
    </Dialog>
  );
}
