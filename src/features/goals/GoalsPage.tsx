import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { monthOf } from "../../domain/calendar";
import type { Goal } from "../../domain/household";
import { formatMoney } from "../../domain/money";
import { goalTarget, savedInGoal } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { ContributeDialog } from "./ContributeDialog";
import { GoalDialog } from "./GoalDialog";

export function GoalsPage() {
  const household = useHousehold();
  const month = monthOf(useToday());
  const [editing, setEditing] = useState<{ goal: Goal | null } | null>(null);
  const [contributingTo, setContributingTo] = useState<Goal | null>(null);

  return (
    <Page title="Sonhos">
      <ul className="max-w-2xl">
        {household.goals.map((goal) => {
          const saved = savedInGoal(goal);
          const target = goalTarget(household, goal, month);
          const missing = target - saved;
          return (
            <li key={goal.id} className="grid gap-3 border-b border-line py-6 first:pt-0">
              <div className="flex items-center justify-between gap-3">
                <h2 className="min-w-0 text-lg font-bold wrap-anywhere">{goal.name}</h2>
                <button type="button" aria-label={`Editar ${goal.name}`} onClick={() => setEditing({ goal })} className="pressable -mr-2 grid size-12 shrink-0 place-items-center rounded-full">
                  <Pencil aria-hidden size={20} />
                </button>
              </div>
              <div>
                <BigAmount cents={saved} />
                <p className="amount text-soft">de {formatMoney(target)}</p>
              </div>
              <Ribbon size="large" label={goal.name} value={saved} total={target} />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="amount">{missing > 0 ? `Faltam ${formatMoney(missing)}` : target > 0 && "Completo"}</span>
                <Button tone="quiet" onClick={() => setContributingTo(goal)}>
                  Guardar
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Button onClick={() => setEditing({ goal: null })} className="sm:justify-self-start">
        <Plus aria-hidden /> Novo sonho
      </Button>
      {editing && <GoalDialog goal={editing.goal} month={month} onClose={() => setEditing(null)} />}
      {contributingTo && <ContributeDialog goal={contributingTo} month={month} onClose={() => setContributingTo(null)} />}
    </Page>
  );
}
