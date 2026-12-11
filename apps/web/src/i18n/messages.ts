import type { Locale } from "./routing";

type Messages = typeof import("@ironrune/ui/messages/fr.json");

const loaders: Record<Locale, () => Promise<{ default: Messages }>> = {
  fr: () => import("@ironrune/ui/messages/fr.json"),
  en: () => import("@ironrune/ui/messages/en.json"),
};

export async function loadMessages(locale: Locale): Promise<Messages> {
  return (await loaders[locale]()).default;
}
