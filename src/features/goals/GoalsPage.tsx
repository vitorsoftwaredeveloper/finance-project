import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { monthOf } from "../../domain/calendar";
import { type Goal, isInvestment } from "../../domain/household";
import { type Cents, formatMoney } from "../../domain/money";
import { goalTarget, monthProgress, savedInGoal } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { ContributeDialog } from "./ContributeDialog";
import { GoalDialog, type GoalKind } from "./GoalDialog";

type GoalRowProps = { goal: Goal; target: Cents | null; onEdit: () => void; onContribute: () => void };

function GoalRow({ goal, target, onEdit, onContribute }: GoalRowProps) {
  const saved = savedInGoal(goal);
  const action = isInvestment(goal) ? "Investir" : "Guardar";
  return (
    <li className="grid gap-3 border-b border-line py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <button type="button" aria-label={`Editar ${goal.name}`} onClick={onEdit} className="min-h-12 min-w-0 flex-1 basis-44 text-left">
          <span className="font-semibold wrap-anywhere">
            {goal.name} <Pencil aria-hidden size={16} className="ml-1 inline text-soft" />
          </span>
          <span className="block text-[0.95rem] text-soft">
            <span className="amount font-semibold text-ink">{formatMoney(saved)}</span>{" "}
            {target === null ? (
              "investidos"
            ) : (
              <>
                de <span className="amount">{formatMoney(target)}</span>
                {target > 0 && saved >= target && " · completo"}
              </>
            )}
          </span>
        </button>
        <Button tone="quiet" aria-label={`${action} em ${goal.name}`} onClick={onContribute}>
          {action}
        </Button>
      </div>
      {target !== null && <Ribbon label={goal.name} value={saved} total={target} />}
    </li>
  );
}

export function GoalsPage() {
  const household = useHousehold();
  const month = monthOf(useToday());
  const { plan, contributed } = monthProgress(household, month);
  const [editing, setEditing] = useState<{ goal: Goal | null; kind: GoalKind } | null>(null);
  const [contributingTo, setContributingTo] = useState<Goal | null>(null);

  const list = (goals: Goal[]) =>
    goals.length > 0 && (
      <ul>
        {goals.map((goal) => (
          <GoalRow
            key={goal.id}
            goal={goal}
            target={goalTarget(household, goal, month)}
            onEdit={() => setEditing({ goal, kind: isInvestment(goal) ? "investment" : "dream" })}
            onContribute={() => setContributingTo(goal)}
          />
        ))}
      </ul>
    );

  return (
    <Page title="Sonhos e investimentos">
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
          <section className="grid gap-3">
            <h2 className="text-lg font-bold">Sonhos</h2>
            {list(household.goals.filter((goal) => !isInvestment(goal)))}
            <Button tone="quiet" onClick={() => setEditing({ goal: null, kind: "dream" })}>
              <Plus aria-hidden /> Novo sonho
            </Button>
          </section>
          <section className="grid gap-3">
            <h2 className="text-lg font-bold">Investimentos</h2>
            {list(household.goals.filter(isInvestment))}
            <Button tone="quiet" onClick={() => setEditing({ goal: null, kind: "investment" })}>
              <Plus aria-hidden /> Novo investimento
            </Button>
          </section>
        </div>
        {(plan.goals > 0 || contributed > 0) && (
          <Card>
            <h2 className="text-lg font-bold">Este mês</h2>
            <BigAmount cents={contributed} size={2.75} />
            {plan.goals > 0 && <Ribbon label="Guardado este mês" value={contributed} total={plan.goals} />}
            <p className="text-soft">
              guardados{plan.goals > 0 && <> de <span className="amount">{formatMoney(plan.goals)}</span></>}
            </p>
          </Card>
        )}
      </div>
      {editing && <GoalDialog {...editing} month={month} onClose={() => setEditing(null)} />}
      {contributingTo && <ContributeDialog goal={contributingTo} month={month} onClose={() => setContributingTo(null)} />}
    </Page>
  );
}
