import type { ReactNode } from "react";

export const Card = ({ children }: { children: ReactNode }) => (
  <section className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl bg-mint p-5 sm:p-7">{children}</section>
);
