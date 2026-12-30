import { clockDay } from "../../domain/calendar";
import { saveDamaged } from "../../store/backup";
import { readDamaged } from "../../store/householdStore";
import { Button } from "../../ui/Button";

export function DamagedCopy() {
  const text = readDamaged();
  if (!text) return null;
  return (
    <Button tone="quiet" onClick={() => void saveDamaged(text, clockDay())}>
      Salvar dados danificados
    </Button>
  );
}
