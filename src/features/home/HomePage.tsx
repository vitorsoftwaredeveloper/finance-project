import { ChevronRight, Settings } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { type Day, dayNumber, daysBetween, monthName, monthOf, weekdayName } from "../../domain/calendar";
import { formatMoney } from "../../domain/money";
import { type Occurrence, unpaidBillsBefore, unpaidBillsIn } from "../../domain/occurrences";
import { monthProgress, savedInGoal, weekSummary } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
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

const until = (end: Day, today: Day) =>
  end === today ? "hoje" : `até ${weekdayName(end).replace("-feira", "")}, dia ${dayNumber(end)}`;

function billsText(unpaid: Occurrence[], late: number, fromBefore: number) {
  if (unpaid.length === 0 && fromBefore === 0) return "Tudo pago";
  return [
    unpaid.length === 1 ? "1 conta" : `${unpaid.length} contas`,
    late > 0 && (late === 1 ? "1 atrasada" : `${late} atrasadas`),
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
    { label: "Dia a dia", cents: plan.daily },
    { label: "Sonhos", cents: plan.goals },
  ].filter(({ cents }) => cents > 0);
  const unpaid = unpaidBillsIn(household, month);
  const fromBefore = unpaidBillsBefore(household, month);
  const upcoming = [...fromBefore, ...unpaid];
  const late = unpaid.filter(({ due }) => due < today).length;
  const missing = unpaid.reduce((total, { cents }) => total + cents, 0);
  const saved = household.goals.reduce((total, goal) => total + savedInGoal(goal), 0);
  const daysWithoutBackup = daysBetween(household.lastBackupOn ?? household.startedOn, today);
  const name = monthName(month);

  return (
    <Page
      title={name.charAt(0).toUpperCase() + name.slice(1)}
      aside={
        <Link to="/ajustes" aria-label="Ajustes" className="pressable -mr-2 grid size-12 place-items-center rounded-full wide:hidden">
          <Settings aria-hidden />
        </Link>
      }
    >
      {daysWithoutBackup > daysUntilReminder && (
        <Link to="/ajustes" className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-sun px-4 py-2 font-semibold text-ink">
          Salve uma cópia dos seus dados
          <ChevronRight aria-hidden className="shrink-0" />
        </Link>
      )}

      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <Card>
            <h2 className="text-lg font-bold">Posso gastar {week.allowance === 0 ? "na semana" : until(week.end, today)}</h2>
            {week.allowance === 0 ? (
              <Link to="/ajustes" className={textLink}>
                Definir valor
              </Link>
            ) : (
              <>
                <BigAmount cents={Math.max(0, week.left)} size={3.25} />
                <Ribbon label="Gasto na semana" value={week.allowance - week.left} total={week.allowance} />
                {week.left < 0 ? (
                  <p className="font-semibold text-tomato">Passou {formatMoney(-week.left)}</p>
                ) : (
                  <p className="text-soft">
                    <span className="amount font-semibold text-ink">{formatMoney(week.allowance - week.left)}</span> gastos de{" "}
                    <span className="amount">{formatMoney(week.allowance)}</span>
                  </p>
                )}
              </>
            )}
          </Card>
          <ul>
            <LinkRow to="/contas" title="Contas a pagar" detail={billsText(unpaid, late, fromBefore.length)} value={formatMoney(missing)} />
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
            <LinkRow to="/sonhos" title="Sonhos" detail={`${formatMoney(contributed)} guardados este mês`} value={formatMoney(saved)} />
          </ul>
        </div>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Próximas contas</h2>
            <Link to="/contas" className={`${textLink} -mr-2 px-2`}>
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
