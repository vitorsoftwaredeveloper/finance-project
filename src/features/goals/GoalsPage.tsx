import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { monthOf } from "../../domain/calendar";
import { goalProgress, isInvestment, openGoals, savedInGoal, withdrawnFromGoal } from "../../domain/goals";
import type { Goal } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { goalTarget, monthProgress } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { Amount } from "../../ui/Amount";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { ContributeDialog } from "./ContributeDialog";
import { GoalDialog } from "./GoalDialog";
import { WithdrawDialog } from "./WithdrawDialog";
import { type GoalKind, kindOf, wording } from "./wording";

type GoalRowProps = { goal: Goal; target: Cents | null; onEdit: () => void; onContribute: () => void; onWithdraw: () => void };

function GoalRow({ goal, target, onEdit, onContribute, onWithdraw }: GoalRowProps) {
  const saved = goalProgress(goal);
  const used = isInvestment(goal) ? 0 : withdrawnFromGoal(goal);
  const { add, take } = wording[kindOf(goal)];
  return (
    <li className="grid gap-3 border-b border-line py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <button type="button" aria-label={`Editar ${goal.name}`} onClick={onEdit} className="min-h-12 min-w-0 flex-1 basis-44 text-left">
          <span className="font-semibold wrap-anywhere">
            {goal.name} <Pencil aria-hidden size={16} className="ml-1 inline text-soft" />
          </span>
          <span className="block text-[0.95rem] text-soft">
            <Amount cents={saved} strong />{" "}
            {target === null ? (
              "investidos"
            ) : (
              <>
                de <Amount cents={target} />
                {target > 0 && saved >= target && " · completo"}
                {used > 0 && (
                  <>
                    {" "}
                    · <Amount cents={used} /> usados
                  </>
                )}
              </>
            )}
          </span>
        </button>
        <div className="flex flex-wrap gap-2">
          {savedInGoal(goal) > 0 && (
            <Button tone="plain" aria-label={`${take.submit} de ${goal.name}`} onClick={onWithdraw}>
              {take.submit}
            </Button>
          )}
          <Button tone="quiet" aria-label={`${add.submit} em ${goal.name}`} onClick={onContribute}>
            {add.submit}
          </Button>
        </div>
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
  const [withdrawingFrom, setWithdrawingFrom] = useState<Goal | null>(null);
  const goals = openGoals(household);

  const list = (goals: Goal[]) =>
    goals.length > 0 && (
      <ul>
        {goals.map((goal) => (
          <GoalRow
            key={goal.id}
            goal={goal}
            target={goalTarget(household, goal, month, month)}
            onEdit={() => setEditing({ goal, kind: kindOf(goal) })}
            onContribute={() => setContributingTo(goal)}
            onWithdraw={() => setWithdrawingFrom(goal)}
          />
        ))}
      </ul>
    );

  return (
    <Page title="Investimentos">
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
          <section className="grid gap-3">
            {list(goals.filter(isInvestment))}
            <Button tone="quiet" onClick={() => setEditing({ goal: null, kind: "investment" })}>
              <Plus aria-hidden /> Novo investimento
            </Button>
          </section>
          <section className="grid gap-3">
            <h2 className="text-lg font-bold">Sonhos</h2>
            {list(goals.filter((goal) => !isInvestment(goal)))}
            <Button tone="quiet" onClick={() => setEditing({ goal: null, kind: "dream" })}>
              <Plus aria-hidden /> Novo sonho
            </Button>
          </section>
        </div>
        {(plan.goals > 0 || contributed > 0) && (
          <Card>
            <h2 className="text-lg font-bold">Este mês</h2>
            <BigAmount cents={contributed} size={2.75} />
            {plan.goals > 0 && <Ribbon label="Investido este mês" value={contributed} total={plan.goals} />}
            <p className="text-soft">
              investidos{plan.goals > 0 && <> de <Amount cents={plan.goals} /></>}
            </p>
          </Card>
        )}
      </div>
      {editing && <GoalDialog {...editing} month={month} onClose={() => setEditing(null)} />}
      {contributingTo && <ContributeDialog goal={contributingTo} month={month} onClose={() => setContributingTo(null)} />}
      {withdrawingFrom && <WithdrawDialog goal={withdrawingFrom} onClose={() => setWithdrawingFrom(null)} />}
    </Page>
  );
}
