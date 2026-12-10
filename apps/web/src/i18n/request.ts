import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { loadMessages } from "./messages";
import { routing } from "./routing";

export default getRequestConfig(async () => {
  const param = await rootLocale();
  const locale = hasLocale(routing.locales, param) ? param : routing.defaultLocale;
  // The cabinet lives in France: show dates in its time zone on server and client alike.
  return { locale, timeZone: "Europe/Paris", messages: await loadMessages(locale) };
});
