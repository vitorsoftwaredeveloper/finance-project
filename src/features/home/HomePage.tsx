import { ChevronRight, Settings } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { type Day, dayNumber, daysBetween, monthName, monthOf } from "../../domain/calendar";
import { openGoals, savedInGoal } from "../../domain/goals";
import { formatMoney, totalCents } from "../../domain/money";
import { type Occurrence, isLate, pendingBefore, pendingIn } from "../../domain/occurrences";
import { monthProgress, weekSummary } from "../../domain/summary";
import { incomesPath, paths } from "../../paths";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { Amount } from "../../ui/Amount";
import { BigAmount } from "../../ui/BigAmount";
import { Card } from "../../ui/Card";
import { Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { ExpandableRow, LinkRow } from "../../ui/Row";
import { EditOccurrenceDialog } from "../bills/EditOccurrenceDialog";
import { OccurrenceRow } from "../bills/OccurrenceRow";

const daysUntilReminder = 7;
const nextBillsShown = 3;
const textLink = "flex min-h-12 items-center font-semibold text-green underline underline-offset-4";

const until = (end: Day, today: Day) => (end === today ? "hoje" : `até dia ${dayNumber(end)}`);

function lateText(late: number, fromBefore: number) {
  return [
    late > 0 && (late === 1 ? "1 conta atrasada" : `${late} contas atrasadas`),
    fromBefore > 0 && `${fromBefore} de meses anteriores`,
  ]
    .filter(Boolean)
    .join(", ");
}

export function HomePage() {
  const household = useHousehold();
  const [editing, setEditing] = useState<Occurrence | null>(null);
  const today = useToday();
  const month = monthOf(today);
  const week = weekSummary(household, today);
  const { plan, covered, contributed } = monthProgress(household, month);
  const remaining = plan.needed - covered;
  const parts = [
    { label: "Contas", cents: plan.bills },
    { label: "Saldo livre", cents: plan.daily },
    { label: "Investimentos", cents: plan.goals },
  ].filter(({ cents }) => cents > 0);
  const unpaid = pendingIn(household, "out", month);
  const fromBefore = pendingBefore(household, "out", month);
  const upcoming = [...fromBefore, ...unpaid];
  const late = unpaid.filter((bill) => isLate(bill, today)).length;
  const lateIncomes = [
    ...pendingBefore(household, "in", month),
    ...pendingIn(household, "in", month).filter((income) => isLate(income, today)),
  ];
  const missing = totalCents(unpaid);
  const overdue = lateText(late, fromBefore.length);
  const saved = openGoals(household).reduce((total, goal) => total + savedInGoal(goal), 0);
  const daysWithoutBackup = daysBetween(household.lastBackupOn ?? household.startedOn, today);
  const name = monthName(month);

  return (
    <Page
      title={name.charAt(0).toUpperCase() + name.slice(1)}
      aside={
        <Link to={paths.settings} aria-label="Ajustes" className="pressable -mr-2 grid size-12 place-items-center rounded-full wide:hidden">
          <Settings aria-hidden />
        </Link>
      }
    >
      {daysWithoutBackup > daysUntilReminder && (
        <Link to={paths.settings} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-sun px-4 py-2 font-semibold text-ink">
          Salve uma cópia dos seus dados
          <ChevronRight aria-hidden className="shrink-0" />
        </Link>
      )}

      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Card>
            <h2 className="text-lg font-bold">Falta pagar</h2>
            <BigAmount cents={missing} size={3.25} />
            {plan.bills > 0 ? (
              <>
                <Ribbon label="Contas pagas" value={plan.bills - missing} total={plan.bills} />
                <p className="text-soft">
                  <Amount cents={plan.bills - missing} strong /> já pagos de{" "}
                  <Amount cents={plan.bills} />
                </p>
              </>
            ) : (
              <p className="text-soft">Nenhuma conta este mês</p>
            )}
            {overdue && <p className="font-semibold text-tomato">{overdue}</p>}
          </Card>
          <ul>
            {lateIncomes.length > 0 && (
              <LinkRow
                to={incomesPath}
                title={lateIncomes.length === 1 ? "1 entrada sem marcar" : `${lateIncomes.length} entradas sem marcar`}
                detail="Já entrou? Marque para acertar o saldo"
                value={formatMoney(totalCents(lateIncomes))}
              />
            )}
            {week.allowance === 0 ? (
              <LinkRow to={paths.settings} title="Posso gastar na semana" value="Definir valor" />
            ) : (
              <LinkRow
                to={paths.spending}
                title={`Posso gastar ${until(week.end, today)}`}
                detail={
                  week.left < 0 ? (
                    <span className="font-semibold text-tomato">Passou {formatMoney(-week.left)}</span>
                  ) : (
                    `${formatMoney(week.allowance - week.left)} gastos de ${formatMoney(week.allowance)}`
                  )
                }
                value={formatMoney(Math.max(0, week.left))}
              />
            )}
            <ExpandableRow
              title="Mês todo"
              detail={remaining > 0 ? `Ainda faltam ${formatMoney(remaining)}` : "Tudo coberto"}
              value={formatMoney(plan.needed)}
            >
              <dl className="grid gap-2 pr-8 pb-4 pl-4">
                {parts.map(({ label, cents }) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-soft">{label}</dt>
                    <dd className="amount">{formatMoney(cents)}</dd>
                  </div>
                ))}
              </dl>
            </ExpandableRow>
            <LinkRow to={paths.goals} title="Investimentos" detail={`${formatMoney(contributed)} investidos este mês`} value={formatMoney(saved)} />
          </ul>
        </div>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Próximas contas</h2>
            <Link to={paths.bills} className={`${textLink} -mr-2 px-2`}>
              {upcoming.length === 0 ? "Adicionar" : "Ver todas"}
            </Link>
          </div>
          <ul>
            {upcoming.slice(0, nextBillsShown).map((occurrence) => (
              <OccurrenceRow key={occurrence.key} occurrence={occurrence} today={today} onOpen={setEditing} />
            ))}
          </ul>
        </section>
      </div>
      {editing && <EditOccurrenceDialog occurrence={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
