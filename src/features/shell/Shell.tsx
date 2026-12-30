import { CalendarRange, ChartNoAxesColumn, House, ListChecks, type LucideIcon, Plus, Settings, Target } from "lucide-react";
import { useState } from "react";
import { NavLink, Navigate, Outlet, useOutletContext } from "react-router";
import type { Expense } from "../../domain/household";
import { useStore } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { ExpenseDialog } from "../expense/ExpenseDialog";
import { Notice } from "./Notice";

type Destination = { to: string; label: string; Icon: LucideIcon };

const beforeExpense: Destination[] = [
  { to: "/", label: "Início", Icon: House },
  { to: "/contas", label: "Contas", Icon: ListChecks },
];
const afterExpense: Destination[] = [
  { to: "/gastos", label: "Resumo", Icon: ChartNoAxesColumn },
  { to: "/ano", label: "Ano", Icon: CalendarRange },
];
const secondary: Destination[] = [
  { to: "/sonhos", label: "Sonhos e investimentos", Icon: Target },
  { to: "/ajustes", label: "Ajustes", Icon: Settings },
];

const TabLink = ({ to, label, Icon }: Destination) => (
  <NavLink
    to={to}
    className="group grid min-h-16 content-center justify-items-center gap-0.5 text-sm text-soft aria-[current=page]:font-bold aria-[current=page]:text-green"
  >
    <Icon aria-hidden className="my-1 group-aria-[current=page]:stroke-[2.5]" />
    {label}
  </NavLink>
);

const SideLink = ({ to, label, Icon }: Destination) => (
  <NavLink
    to={to}
    className="pressable flex min-h-12 items-center gap-3 rounded-xl px-4 py-2 leading-tight text-soft hover:bg-mint aria-[current=page]:bg-mint aria-[current=page]:font-bold aria-[current=page]:text-green"
  >
    <Icon aria-hidden className="shrink-0" /> {label}
  </NavLink>
);

type ExpenseEditor = { openExpense: (expense: Expense) => void };

export const useExpenseEditor = () => useOutletContext<ExpenseEditor>();

export function Shell() {
  const { household, problem } = useStore();
  const [editing, setEditing] = useState<{ expense: Expense | null } | null>(null);
  if (!household) return <Navigate to="/comecar" replace />;

  const startExpense = () => setEditing({ expense: null });
  const context: ExpenseEditor = { openExpense: (expense) => setEditing({ expense }) };

  return (
    <div className="grid min-h-dvh grid-rows-[1fr_auto] wide:grid-cols-[15rem_1fr] wide:grid-rows-1">
      <a href="#conteudo" className="fixed top-2 left-2 z-20 -translate-y-20 rounded-xl bg-green px-4 py-3 text-on-green focus:translate-y-0">
        Pular para o conteúdo
      </a>
      <nav aria-label="Principal" className="sticky top-0 hidden h-dvh content-start gap-1 overflow-y-auto border-r border-line bg-surface p-4 wide:grid">
        <p className="px-4 py-3 text-xl font-bold text-green">Meu Mês</p>
        {[...beforeExpense, ...afterExpense].map((each) => (
          <SideLink key={each.to} {...each} />
        ))}
        <Button onClick={startExpense} className="my-4">
          <Plus aria-hidden /> Lançar gasto
        </Button>
        {secondary.map((each) => (
          <SideLink key={each.to} {...each} />
        ))}
      </nav>

      <div className="min-w-0 pt-[env(safe-area-inset-top)]">
        {problem === "notSaved" && (
          <p role="alert" className="bg-tomato px-4 py-3 text-center font-semibold text-paper">
            Não consegui salvar neste aparelho. <NavLink to="/ajustes" className="underline">Salve uma cópia</NavLink>.
          </p>
        )}
        <Outlet context={context} />
      </div>

      <nav aria-label="Principal" className="sticky bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] wide:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {beforeExpense.map((each) => (
            <TabLink key={each.to} {...each} />
          ))}
          <button type="button" onClick={startExpense} aria-label="Gastei: lançar gasto" className="pressable grid min-h-16 content-center justify-items-center gap-0.5 text-sm font-bold text-green">
            <span className="grid h-8 w-12 place-items-center rounded-full bg-green text-on-green">
              <Plus aria-hidden strokeWidth={2.5} />
            </span>
            Gastei
          </button>
          {afterExpense.map((each) => (
            <TabLink key={each.to} {...each} />
          ))}
        </div>
      </nav>

      <Notice />
      {editing && <ExpenseDialog expense={editing.expense} onClose={() => setEditing(null)} />}
    </div>
  );
}
