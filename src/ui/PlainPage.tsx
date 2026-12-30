import type { ReactNode } from "react";
import { PageTitle } from "./Page";

export const PlainPage = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="mx-auto grid min-h-dvh w-full max-w-lg content-start gap-6 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 sm:pt-16">
    <PageTitle title={title} />
    {children}
  </main>
);
