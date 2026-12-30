import { paths } from "../../paths";
import { saveBackup } from "../../store/backup";
import { useStore } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { PlainPage } from "../../ui/PlainPage";

export function ErrorPage() {
  const { household } = useStore();
  return (
    <PlainPage title="Algo deu errado">
      <h1 className="text-3xl font-bold">Algo deu errado</h1>
      <p role="alert">
        Não consegui mostrar esta tela.{household && " Seus dados continuam neste aparelho. Salve uma cópia por segurança."}
      </p>
      <div className="grid gap-3">
        <Button onClick={() => window.location.assign(paths.home)}>Voltar ao início</Button>
        {household && (
          <Button tone="quiet" onClick={() => void saveBackup(household)}>
            Salvar cópia
          </Button>
        )}
      </div>
    </PlainPage>
  );
}
