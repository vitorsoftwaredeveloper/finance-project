import {
  Bus,
  CalendarDays,
  Ellipsis,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  type LucideIcon,
  ShoppingBasket,
  Sun,
} from "lucide-react";
import { type CategoryId, categoryIds } from "../domain/household";

export const categories: Record<CategoryId, { label: string; Icon: LucideIcon }> = {
  mercado: { label: "Mercado", Icon: ShoppingBasket },
  casa: { label: "Casa", Icon: House },
  transporte: { label: "Transporte", Icon: Bus },
  saude: { label: "Saúde", Icon: HeartPulse },
  escola: { label: "Escola", Icon: GraduationCap },
  lazer: { label: "Lazer", Icon: Sun },
  presentes: { label: "Presentes", Icon: Gift },
  outros: { label: "Outros", Icon: Ellipsis },
  semana: { label: "A semana", Icon: CalendarDays },
};

export const categoryOptions = categoryIds.map((value) => {
  const { label, Icon } = categories[value];
  return { value, label, icon: <Icon aria-hidden size={22} /> };
});

export const billCategoryOptions = categoryOptions.filter(({ value }) => value !== "semana");
