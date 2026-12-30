import { useState } from "react";
import { type Month, today } from "../../domain/calendar";
import { removeGoal, saveGoal, saveGoalStartedWith, savedInGoal } from "../../domain/goals";
import { type Goal, amountIn, newGoal, withAmountFrom } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { MoneyField, NameField } from "../../ui/fields";
import { SavingsEntries } from "./SavingsEntries";
import { type GoalKind, wording } from "./wording";

type GoalDialogProps = { goal: Goal | null; kind: GoalKind; month: Month; onClose: () => void };

export function GoalDialog({ goal, kind, month, onClose }: GoalDialogProps) {
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState<Goal["target"] | null>(
    goal?.target ?? (kind === "investment" ? { kind: "open" } : null),
  );
  const [monthly, setMonthly] = useState<Cents | null>(goal ? amountIn(goal.monthly, month) : null);
  const [contributions, setContributions] = useState(goal?.contributions ?? []);
  const [withdrawals, setWithdrawals] = useState(goal?.withdrawals ?? []);
  const available = goal ? savedInGoal({ ...goal, contributions, withdrawals }) : 0;
  const [startedWith, setStartedWith] = useState<Cents | null>(null);
  const isEmpty = contributions.length === 0;
  const reserve = target?.kind === "reserve";
  const text = wording[kind].form;

  function submit() {
    if (!target) return;
    const named = name.trim();
    const plannedMonthly = withAmountFrom(goal?.monthly ?? [], month, monthly ?? 0);
    const edited: Goal = goal
      ? { ...goal, name: named, target, monthly: plannedMonthly, contributions, withdrawals }
      : newGoal(named, target, plannedMonthly);
    change(isEmpty && startedWith ? saveGoalStartedWith(edited, startedWith) : saveGoal(edited), `${edited.name}: salvo`);
    onClose();
  }

  function remove(removed: Goal) {
    change(removeGoal(removed.id, today()), `${name}: apagado`);
    onClose();
  }

  return (
    <Dialog title={goal ? goal.name : text.title} onClose={onClose}>
      <DialogForm
        submitLabel="Salvar"
        onSubmit={submit}
        extra={
          goal &&
          !reserve && (
            <Button tone="danger" onClick={() => remove(goal)}>
              Apagar
            </Button>
          )
        }
      >
        <NameField value={name} onChange={setName} placeholder={text.placeholder} />
        {kind === "dream" && (
          <MoneyField
            label="Quanto custa"
            cents={target?.kind === "amount" ? target.cents : null}
            onChange={(cents) => setTarget(cents === null ? null : { kind: "amount", cents })}
            required
          />
        )}
        {target?.kind === "open" && (
          <MoneyField
            label="Quero chegar a (opcional)"
            cents={target.cents ?? null}
            onChange={(cents) => setTarget(cents ? { kind: "open", cents } : { kind: "open" })}
          />
        )}
        <MoneyField label={text.monthly} cents={monthly} onChange={setMonthly} />
        {isEmpty && <MoneyField label="Já tenho" cents={startedWith} onChange={setStartedWith} />}
        <SavingsEntries
          title={text.list}
          entries={contributions}
          canRemove={({ cents }) => cents <= available}
          onRemove={(id) => setContributions(contributions.filter((each) => each.id !== id))}
        />
        <SavingsEntries
          title={text.taken}
          entries={withdrawals}
          onRemove={(id) => setWithdrawals(withdrawals.filter((each) => each.id !== id))}
        />
      </DialogForm>
    </Dialog>
  );
}
