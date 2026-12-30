import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { monthOf } from "../../domain/calendar";
import type { Goal } from "../../domain/household";
import { formatMoney } from "../../domain/money";
import { goalTarget, monthProgress, savedInGoal } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { ContributeDialog } from "./ContributeDialog";
import { GoalDialog } from "./GoalDialog";

export function GoalsPage() {
  const household = useHousehold();
  const month = monthOf(useToday());
  const { plan, contributed } = monthProgress(household, month);
  const [editing, setEditing] = useState<{ goal: Goal | null } | null>(null);
  const [contributingTo, setContributingTo] = useState<Goal | null>(null);

  return (
    <Page title="Sonhos">
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <ul>
            {household.goals.map((goal) => {
              const saved = savedInGoal(goal);
              const target = goalTarget(household, goal, month);
              return (
                <li key={goal.id} className="grid gap-3 border-b border-line py-5 first:pt-0 last:border-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <button
                      type="button"
                      aria-label={`Editar ${goal.name}`}
                      onClick={() => setEditing({ goal })}
                      className="min-h-12 min-w-0 flex-1 basis-44 text-left"
                    >
                      <span className="font-semibold wrap-anywhere">
                        {goal.name} <Pencil aria-hidden size={16} className="ml-1 inline text-soft" />
                      </span>
                      <span className="block text-[0.95rem] text-soft">
                        <span className="amount font-semibold text-ink">{formatMoney(saved)}</span> de{" "}
                        <span className="amount">{formatMoney(target)}</span>
                        {target > 0 && saved >= target && " · completo"}
                      </span>
                    </button>
                    <Button tone="quiet" aria-label={`Guardar em ${goal.name}`} onClick={() => setContributingTo(goal)}>
                      Guardar
                    </Button>
                  </div>
                  <Ribbon label={goal.name} value={saved} total={target} />
                </li>
              );
            })}
          </ul>
          <Button tone="plain" onClick={() => setEditing({ goal: null })}>
            <Plus aria-hidden /> Novo sonho
          </Button>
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
      {editing && <GoalDialog goal={editing.goal} month={month} onClose={() => setEditing(null)} />}
      {contributingTo && <ContributeDialog goal={contributingTo} month={month} onClose={() => setContributingTo(null)} />}
    </Page>
  );
}
