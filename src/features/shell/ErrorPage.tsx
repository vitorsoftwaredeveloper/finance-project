import { clockDay } from "../../domain/calendar";
import { saveBackup } from "../../store/backup";
import { useStore } from "../../store/householdStore";
import { Button } from "../../ui/Button";

export function ErrorPage() {
  const { household } = useStore();
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-lg content-start gap-6 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 sm:pt-16">
      <title>Algo deu errado · Meu Mês</title>
      <h1 className="text-3xl font-bold">Algo deu errado</h1>
      <p role="alert">
        Não consegui mostrar esta tela.{household && " Seus dados continuam neste aparelho. Salve uma cópia por segurança."}
      </p>
      <div className="grid gap-3">
        <Button onClick={() => window.location.assign("/")}>Voltar ao início</Button>
        {household && (
          <Button tone="quiet" onClick={() => void saveBackup(household, clockDay())}>
            Salvar cópia
          </Button>
        )}
      </div>
    </main>
  );
}
