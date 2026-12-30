import { useState } from "react";
import { setPreferences } from "../../domain/changes";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { Choice, MoneyField } from "../../ui/fields";

type Side = "positive" | "negative";

const sides: { value: Side; label: string }[] = [
  { value: "positive", label: "Tinha dinheiro" },
  { value: "negative", label: "No vermelho" },
];

type OpeningBalanceDialogProps = { title: string; openingCents: Cents; onClose: () => void };

export function OpeningBalanceDialog({ title, openingCents, onClose }: OpeningBalanceDialogProps) {
  const [cents, setCents] = useState<Cents | null>(Math.abs(openingCents));
  const [side, setSide] = useState<Side>(openingCents < 0 ? "negative" : "positive");

  function submit() {
    if (cents === null) return;
    change(setPreferences({ openingCents: side === "negative" && cents > 0 ? -cents : cents }), "Ajustes salvos");
    onClose();
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <DialogForm submitLabel="Salvar" onSubmit={submit}>
        <Choice label="A conta estava" value={side} options={sides} onChange={setSide} />
        <MoneyField label={side === "negative" ? "Quanto devia?" : "Quanto tinha?"} cents={cents} onChange={setCents} size="hero" required allowZero autoFocus />
      </DialogForm>
    </Dialog>
  );
}
