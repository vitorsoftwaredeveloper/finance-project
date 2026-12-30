import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { shortDate } from "../../domain/calendar";
import { paths } from "../../paths";
import { type FileProblem, type ParsedFile, parse } from "../../store/householdFile";
import { replaceHousehold, useStore } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { Dialog, DialogForm } from "../../ui/Dialog";

const problems: Record<FileProblem, string> = {
  unreadable: "Este arquivo não é uma cópia do Meu Mês. Nada mudou.",
  newer: "Esta cópia é de uma versão mais nova. Atualize a página e tente de novo.",
};

export function OpenBackup({ label }: { label: string }) {
  const { household } = useStore();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<ParsedFile | null>(null);
  const [asking, setAsking] = useState(false);

  function restore() {
    if (!file?.ok) return;
    replaceHousehold(file.household, "Cópia aberta");
    void navigate(paths.home);
  }

  return (
    <div className="grid gap-2">
      <Button tone="quiet" onClick={() => input.current?.click()}>
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (event) => {
          const [chosen] = event.target.files ?? [];
          if (!chosen) return;
          event.target.value = "";
          const parsed = parse(await chosen.text().catch(() => ""));
          setFile(parsed);
          setAsking(parsed.ok);
        }}
      />
      {file && !file.ok && (
        <p role="alert" className="font-semibold text-tomato">
          {problems[file.problem]}
        </p>
      )}
      {asking && file?.ok && (
        <Dialog title="Abrir esta cópia?" onClose={() => setAsking(false)}>
          <DialogForm submitLabel="Abrir cópia" onSubmit={restore}>
            <p>
              Data: {shortDate(file.savedOn)}. Contas e entradas: {file.household.items.length}. Gastos:{" "}
              {file.household.expenses.length}.
            </p>
            {household && <p className="font-semibold">Ela substitui tudo o que está neste aparelho.</p>}
          </DialogForm>
        </Dialog>
      )}
    </div>
  );
}
