import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef } from "react";
import { useBlocker } from "react-router";
import { Button } from "./Button";

function followVisibleArea(dialog: HTMLDialogElement) {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  const update = () => {
    const hidden = window.innerHeight - viewport.height - viewport.offsetTop;
    dialog.style.setProperty("--visible-height", `${viewport.height}px`);
    dialog.style.setProperty("--keyboard-inset", `${Math.max(0, hidden)}px`);
  };
  update();
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}

type DialogProps = { title: string; onClose: () => void; children: ReactNode };

export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const edited = useRef(false);
  const titleId = useId();
  const goingBack = useBlocker(({ historyAction }) => historyAction === "POP");

  useEffect(() => {
    if (goingBack.state !== "blocked") return;
    goingBack.reset();
    onClose();
  }, [goingBack, onClose]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const stopFollowing = followVisibleArea(dialog);
    return () => {
      stopFollowing();
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onInput={() => {
        edited.current = true;
      }}
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("form button")) edited.current = true;
        if (event.target === event.currentTarget && !edited.current) onClose();
      }}
      className="sheet flex-col overflow-hidden rounded-t-2xl bg-surface text-ink open:flex sm:rounded-2xl"
    >
      <header className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
        <h2 id={titleId} className="line-clamp-2 min-w-0 text-xl font-bold wrap-anywhere">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Fechar" className="pressable grid size-12 shrink-0 place-items-center rounded-full">
          <X aria-hidden />
        </button>
      </header>
      {children}
    </dialog>
  );
}

type DialogFormProps = { submitLabel: string; onSubmit: () => void; children: ReactNode; extra?: ReactNode };

export function DialogForm({ submitLabel, onSubmit, children, extra }: DialogFormProps) {
  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="grid min-h-0 gap-5 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">{children}</div>
      <footer className="flex flex-wrap gap-2 border-t border-line px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {extra}
        <Button type="submit" className="flex-1">
          {submitLabel}
        </Button>
      </footer>
    </form>
  );
}
