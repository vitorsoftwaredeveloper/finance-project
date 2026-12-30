import { useState } from "react";
import { setPreferences } from "../../domain/changes";
import type { Cents } from "../../domain/money";
import { change } from "../../store/householdStore";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { MoneyField } from "../../ui/fields";

type OpeningBalanceDialogProps = { title: string; openingCents: Cents; onClose: () => void };

export function OpeningBalanceDialog({ title, openingCents, onClose }: OpeningBalanceDialogProps) {
  const [cents, setCents] = useState<Cents | null>(openingCents);

  function submit() {
    if (cents === null) return;
    change(setPreferences({ openingCents: cents }), "Ajustes salvos");
    onClose();
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <DialogForm submitLabel="Salvar" onSubmit={submit}>
        <MoneyField label="Quanto tinha?" cents={cents} onChange={setCents} size="hero" required allowZero autoFocus />
      </DialogForm>
    </Dialog>
  );
}
