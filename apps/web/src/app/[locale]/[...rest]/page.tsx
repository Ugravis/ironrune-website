import { notFound } from "next/navigation";

/** Always a 404: nothing to validate for instant navigation. */
export const instant = false;

/** Unknown paths under a locale: render the localized not-found page. */
export default function CatchAll() {
  notFound();
}
