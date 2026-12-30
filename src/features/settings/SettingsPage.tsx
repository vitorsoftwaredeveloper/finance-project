import { useState } from "react";
import { clockDay, dayAndMonth, dayIn, monthOf, shortDate, weeksPerMonth } from "../../domain/calendar";
import { type Change, setPreferences, setWeekly } from "../../domain/changes";
import { amountIn } from "../../domain/household";
import { formatMoney, formatMoneyInput, maxCents, parseMoney } from "../../domain/money";
import { costOfLiving, monthPlan } from "../../domain/summary";
import { saveBackup } from "../../store/backup";
import { useToday } from "../../store/clock";
import { change, eraseEverything, useHousehold } from "../../store/householdStore";
import { type Theme, chooseTheme, themes, useTheme } from "../../store/theme";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Page } from "../../ui/Page";
import { ButtonRow } from "../../ui/Row";
import { Stepper } from "../../ui/Stepper";
import { Tabs } from "../../ui/Tabs";
import { DamagedCopy } from "./DamagedCopy";
import { OpenBackup } from "./OpenBackup";
import { OpeningBalanceDialog } from "./OpeningBalanceDialog";

const weeklyStep = 1_000;
const marginStep = 5;

const themeLabels: Record<Theme, string> = { auto: "Automático", light: "Claro", dark: "Escuro" };
const themeOptions = themes.map((value) => ({ value, label: themeLabels[value] }));

const parseWhole = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text) : null);
const adjust = (apply: Change) => change(apply, "Ajustes salvos");

export function SettingsPage() {
  const household = useHousehold();
  const theme = useTheme();
  const month = monthOf(useToday());
  const [open, setOpen] = useState<"opening" | "erasing" | null>(null);
  const close = () => setOpen(null);
  const weekly = amountIn(household.weekly, month);
  const { needed, margin } = monthPlan(household, month);
  const openingTitle = `No banco em ${dayAndMonth(dayIn(monthOf(household.startedOn), 1))}`;

  async function backup() {
    const savedOn = clockDay();
    const copy: Change = setPreferences({ lastBackupOn: savedOn });
    if (await saveBackup(copy(household), savedOn)) change(copy);
  }

  return (
    <Page title="Ajustes">
      <div className="two-columns">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <Card>
            <h2 className="text-lg font-bold">Com esse plano, o mês precisa de</h2>
            <BigAmount cents={needed} size={2.75} />
          </Card>
          <ul>
            <Stepper
              label="Gastar por semana"
              detail={`${formatMoney(weekly * weeksPerMonth)} no mês`}
              value={weekly}
              step={weeklyStep}
              min={0}
              max={maxCents}
              format={formatMoney}
              formatInput={formatMoneyInput}
              parse={parseMoney}
              onChange={(cents) => adjust(setWeekly(month, cents))}
            />
            <Stepper
              label="Folga para imprevistos"
              detail={`O ideal é sobrar ${formatMoney(margin)}`}
              value={household.marginPercent}
              step={marginStep}
              min={0}
              max={100}
              format={(percent) => `${percent}%`}
              parse={parseWhole}
              onChange={(marginPercent) => adjust(setPreferences({ marginPercent }))}
            />
            <Stepper
              label="Tamanho da reserva"
              detail={`${formatMoney(costOfLiving(household, month) * household.reserveMonths)} para juntar`}
              value={household.reserveMonths}
              step={1}
              min={1}
              max={24}
              format={(months) => (months === 1 ? "1 mês" : `${months} meses`)}
              parse={parseWhole}
              onChange={(reserveMonths) => adjust(setPreferences({ reserveMonths }))}
            />
          </ul>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
          <ul>
            <ButtonRow title={openingTitle} value={formatMoney(household.openingCents)} onClick={() => setOpen("opening")} />
          </ul>
          <section className="grid gap-3">
            <h2 className="text-lg font-bold">Aparência</h2>
            <Tabs label="Aparência" value={theme} options={themeOptions} onChange={chooseTheme} />
          </section>
          <section className="grid gap-3">
            <h2 className="text-lg font-bold">Seus dados</h2>
            <p>
              Ficam só neste aparelho.{" "}
              {household.lastBackupOn ? `Última cópia: ${shortDate(household.lastBackupOn)}.` : "Você ainda não tem cópia."}
            </p>
            <Button onClick={() => void backup()}>Salvar cópia</Button>
            <OpenBackup label="Abrir cópia" />
            <DamagedCopy />
            <p className="text-soft">Quem abrir o arquivo consegue ler os dados.</p>
            <Button tone="danger" onClick={() => setOpen("erasing")}>
              Apagar tudo
            </Button>
          </section>
        </div>
      </div>

      {open === "opening" && <OpeningBalanceDialog title={openingTitle} openingCents={household.openingCents} onClose={close} />}
      {open === "erasing" && (
        <Dialog title="Apagar tudo?" onClose={close}>
          <DialogForm submitLabel="Apagar tudo" onSubmit={eraseEverything}>
            <p>Contas, gastos, sonhos e investimentos somem deste aparelho. Sem uma cópia, não dá para recuperar.</p>
          </DialogForm>
        </Dialog>
      )}
    </Page>
  );
}
