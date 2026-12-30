import { X } from "lucide-react";
import { useState } from "react";
import { type Month, shortDate } from "../../domain/calendar";
import { removeGoal, saveGoal, saveGoalStartedWith } from "../../domain/changes";
import { type Goal, amountIn, newId, withAmountFrom } from "../../domain/household";
import { type Cents, formatMoney } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { InputField, MoneyField } from "../../ui/fields";

const wording = {
  dream: { title: "Novo sonho", placeholder: "Viagem", monthly: "Guardar por mês", list: "Já guardado" },
  investment: { title: "Novo investimento", placeholder: "Tesouro Direto", monthly: "Investir por mês", list: "Já investido" },
};

export type GoalKind = keyof typeof wording;

type GoalDialogProps = { goal: Goal | null; kind: GoalKind; month: Month; onClose: () => void };

export function GoalDialog({ goal, kind, month, onClose }: GoalDialogProps) {
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState<Goal["target"] | null>(
    goal?.target ?? (kind === "investment" ? { kind: "open" } : null),
  );
  const [monthly, setMonthly] = useState<Cents | null>(goal ? amountIn(goal.monthly, month) : null);
  const [contributions, setContributions] = useState(goal?.contributions ?? []);
  const [startedWith, setStartedWith] = useState<Cents | null>(null);
  const isEmpty = contributions.length === 0;
  const reserve = target?.kind === "reserve";
  const text = wording[kind];

  function submit() {
    if (!target) return;
    const edited: Goal = {
      id: goal?.id ?? newId(),
      name: name.trim(),
      target,
      monthly: withAmountFrom(goal?.monthly ?? [], month, monthly ?? 0),
      contributions,
    };
    change(isEmpty && startedWith ? saveGoalStartedWith(edited, startedWith) : saveGoal(edited), `${edited.name}: salvo`);
    onClose();
  }

  function remove({ id }: Goal) {
    change(removeGoal(id), `${name}: apagado`);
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
        <InputField label="Nome" value={name} onChange={setName} placeholder={text.placeholder} required pattern=".*\S.*" maxLength={80} />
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
        {contributions.length > 0 && (
          <section>
            <h3 className="font-semibold">{text.list}</h3>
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
