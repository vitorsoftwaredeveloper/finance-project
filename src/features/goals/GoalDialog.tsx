import { X } from "lucide-react";
import { useState } from "react";
import { type Month, shortDate } from "../../domain/calendar";
import { removeGoal, saveGoal } from "../../domain/changes";
import { type Goal, amountIn, newId, withAmountFrom } from "../../domain/household";
import { type Cents, formatMoney } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { InputField, MoneyField } from "../../ui/fields";

type GoalDialogProps = { goal: Goal | null; month: Month; onClose: () => void };

export function GoalDialog({ goal, month, onClose }: GoalDialogProps) {
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState<Goal["target"] | null>(goal?.target ?? null);
  const [monthly, setMonthly] = useState<Cents | null>(goal ? amountIn(goal.monthly, month) : null);
  const [contributions, setContributions] = useState(goal?.contributions ?? []);
  const automatic = target?.kind === "reserve";

  function submit() {
    if (!target) return;
    change(
      saveGoal({
        id: goal?.id ?? newId(),
        name: name.trim(),
        target,
        monthly: withAmountFrom(goal?.monthly ?? [], month, monthly ?? 0),
        contributions,
      }),
      `${name.trim()}: salvo`,
    );
    onClose();
  }

  function remove({ id }: Goal) {
    change(removeGoal(id), `${name}: apagado`);
    onClose();
  }

  return (
    <Dialog title={goal ? goal.name : "Novo sonho"} onClose={onClose}>
      <DialogForm
        submitLabel="Salvar"
        onSubmit={submit}
        extra={
          goal &&
          !automatic && (
            <Button tone="danger" onClick={() => remove(goal)}>
              Apagar
            </Button>
          )
        }
      >
        <InputField label="Nome" value={name} onChange={setName} placeholder="Viagem" required pattern=".*\S.*" maxLength={80} />
        {!automatic && (
          <MoneyField
            label="Quanto custa"
            cents={target?.cents ?? null}
            onChange={(cents) => setTarget(cents === null ? null : { kind: "amount", cents })}
            required
          />
        )}
        <MoneyField label="Guardar por mês" cents={monthly} onChange={setMonthly} />
        {contributions.length > 0 && (
          <section>
            <h3 className="font-semibold">Já guardado</h3>
            <ul>
              {contributions.map(({ id, date, cents }) => (
                <li key={id} className="flex items-center justify-between border-b border-line last:border-0">
                  <span className="text-soft">{shortDate(date)}</span>
                  <span className="flex items-center">
                    <span className="amount font-semibold">{formatMoney(cents)}</span>
                    <button
                      type="button"
                      aria-label={`Tirar ${formatMoney(cents)} de ${shortDate(date)}`}
                      onClick={() => setContributions(contributions.filter((each) => each.id !== id))}
                      className="pressable -mr-3 grid size-12 place-items-center rounded-full"
                    >
                      <X aria-hidden size={20} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </DialogForm>
    </Dialog>
  );
}
