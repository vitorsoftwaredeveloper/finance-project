import { useState } from "react";
import { type Month, today } from "../../domain/calendar";
import { editGoal, removeGoal, saveGoal, savedInGoal, startGoalWith } from "../../domain/goals";
import { type Goal, amountIn, newGoal } from "../../domain/household";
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
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const kept = (entries: Goal["contributions"] = []) => entries.filter(({ id }) => !removedIds.includes(id));
  const contributions = kept(goal?.contributions);
  const withdrawals = kept(goal?.withdrawals);
  const removeEntry = (id: string) => setRemovedIds([...removedIds, id]);
  const available = goal ? savedInGoal({ ...goal, contributions, withdrawals }) : 0;
  const [startedWith, setStartedWith] = useState<Cents | null>(null);
  const isEmpty = contributions.length === 0;
  const reserve = target?.kind === "reserve";
  const text = wording[kind].form;

  function submit() {
    if (!target) return;
    const named = name.trim();
    const monthlyCents = monthly ?? 0;
    const edited = goal ?? newGoal(named, target, [{ from: month, cents: monthlyCents }]);
    const save = goal ? editGoal(goal.id, { name: named, target, monthlyCents, month, removedIds }) : saveGoal(edited);
    const start = isEmpty && startedWith ? startGoalWith(edited.id, startedWith) : null;
    change((household) => (start ? start(save(household)) : save(household)), `${named}: salvo`);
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
          onRemove={removeEntry}
        />
        <SavingsEntries
          title={text.taken}
          entries={withdrawals}
          onRemove={removeEntry}
        />
      </DialogForm>
    </Dialog>
  );
}
