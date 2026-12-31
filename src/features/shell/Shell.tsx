import { CalendarRange, ChartNoAxesColumn, House, ListChecks, type LucideIcon, PanelLeftClose, PanelLeftOpen, Plus, Settings, TrendingUp } from "lucide-react";
import { useState } from "react";
import { NavLink, Navigate, Outlet } from "react-router";
import { paths } from "../../paths";
import { useStore } from "../../store/householdStore";
import { collapseMenu, useMenuCollapsed } from "../../store/menu";
import { Button } from "../../ui/Button";
import { ExpenseDialog } from "../expense/ExpenseDialog";
import { Notice } from "./Notice";

type Destination = { to: string; label: string; Icon: LucideIcon };

const beforeExpense: Destination[] = [
  { to: paths.home, label: "Início", Icon: House },
  { to: paths.bills, label: "Contas", Icon: ListChecks },
];
const afterExpense: Destination[] = [
  { to: paths.spending, label: "Resumo", Icon: ChartNoAxesColumn },
  { to: paths.year, label: "Ano", Icon: CalendarRange },
];
const secondary: Destination[] = [
  { to: paths.goals, label: "Investimentos", Icon: TrendingUp },
  { to: paths.settings, label: "Ajustes", Icon: Settings },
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

const SideLink = ({ to, label, Icon, collapsed }: Destination & { collapsed: boolean }) => (
  <NavLink
    to={to}
    title={collapsed ? label : undefined}
    className="pressable flex min-h-12 items-center gap-3 rounded-xl px-4 text-soft in-data-collapsed:justify-center in-data-collapsed:px-0 hover:bg-mint aria-[current=page]:bg-mint aria-[current=page]:font-bold aria-[current=page]:text-green"
  >
    <Icon aria-hidden className="shrink-0" /> <span className="in-data-collapsed:sr-only">{label}</span>
  </NavLink>
);

export function Shell() {
  const { household, problem } = useStore();
  const collapsed = useMenuCollapsed();
  const [addingExpense, setAddingExpense] = useState(false);
  if (!household) return <Navigate to={paths.start} replace />;

  const startExpense = () => setAddingExpense(true);
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = collapsed ? "Expandir menu" : "Retrair menu";

  return (
    <div
      data-collapsed={collapsed || undefined}
      className="grid min-h-dvh grid-rows-[1fr_auto] [--menu-width:15rem] data-collapsed:[--menu-width:5rem] wide:grid-cols-[var(--menu-width)_1fr] wide:grid-rows-1"
    >
      <a href="#conteudo" className="fixed top-2 left-2 z-20 -translate-y-20 rounded-xl bg-green px-4 py-3 text-on-green focus:translate-y-0">
        Pular para o conteúdo
      </a>
      <nav aria-label="Principal" className="sticky top-0 hidden h-dvh grid-cols-[minmax(0,1fr)] content-start gap-1 overflow-y-auto border-r border-line bg-surface p-4 wide:grid">
        <div className="flex min-h-12 items-center justify-between in-data-collapsed:justify-center">
          <p className="pl-4 text-xl font-bold text-green in-data-collapsed:hidden">Meu Mês</p>
          <button
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => collapseMenu(!collapsed)}
            className="pressable grid min-h-12 w-12 max-w-full place-items-center rounded-xl text-soft hover:bg-mint"
          >
            <ToggleIcon aria-hidden />
          </button>
        </div>
        {[...beforeExpense, ...afterExpense].map((each) => (
          <SideLink key={each.to} {...each} collapsed={collapsed} />
        ))}
        <Button onClick={startExpense} title={collapsed ? "Lançar gasto" : undefined} className="my-4 in-data-collapsed:px-0!">
          <Plus aria-hidden className="shrink-0" /> <span className="in-data-collapsed:sr-only">Lançar gasto</span>
        </Button>
        {secondary.map((each) => (
          <SideLink key={each.to} {...each} collapsed={collapsed} />
        ))}
      </nav>

      <div className="min-w-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
        {problem === "notSaved" && (
          <p role="alert" className="bg-tomato px-4 py-3 text-center font-semibold text-paper">
            Não consegui salvar neste aparelho. <NavLink to={paths.settings} className="underline">Salve uma cópia</NavLink>.
          </p>
        )}
        <Outlet />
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
      {addingExpense && <ExpenseDialog expense={null} onClose={() => setAddingExpense(false)} />}
    </div>
  );
}
