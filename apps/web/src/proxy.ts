import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next internals, Vercel internals and files with an extension.
  // "/" on its own: under a basePath the bare root (`/ironrune`) does not match the pattern.
  matcher: ["/", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
