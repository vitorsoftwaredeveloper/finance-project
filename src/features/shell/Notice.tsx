import { useEffect, useState } from "react";
import { dismissNotice, useStore } from "../../store/householdStore";

const visibleFor = 8_000;

export function Notice() {
  const { notice } = useStore();
  const [heldId, setHeldId] = useState<number | null>(null);
  const held = notice !== null && notice.id === heldId;

  useEffect(() => {
    if (!notice || held) return;
    const timer = setTimeout(dismissNotice, visibleFor);
    return () => clearTimeout(timer);
  }, [notice, held]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 grid justify-items-center wide:bottom-6 wide:left-[calc(var(--menu-width)+1rem)]">
      {notice && (
        <div
          key={notice.id}
          onPointerEnter={() => setHeldId(notice.id)}
          onPointerLeave={() => setHeldId(null)}
          onFocus={() => setHeldId(notice.id)}
          onBlur={() => setHeldId(null)}
          className="notice pointer-events-auto flex max-w-full items-center gap-2 rounded-xl bg-ink pl-4 text-paper shadow-lg shadow-black/20"
        >
          <span className="min-w-0 truncate">{notice.message}</span>
          <button type="button" onClick={notice.undo} className="pressable min-h-12 shrink-0 px-4 font-bold underline underline-offset-4">
            Desfazer
          </button>
        </div>
      )}
    </div>
  );
}
