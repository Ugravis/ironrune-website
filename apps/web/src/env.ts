import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.url().default("http://localhost:4000"),
  /** Public site URL, base path included (e.g. `https://example.com/ironrune`). */
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  /** Sub-path the site is served under (e.g. `/ironrune`), empty at the domain root. */
  NEXT_PUBLIC_BASE_PATH: z
    .string()
    .regex(/^(\/[\w-]+)*$/, "must start with / and have no trailing slash")
    .default(""),
});

// NEXT_PUBLIC_* must be referenced statically to be inlined in client bundles.
export const env = envSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH,
});

/** Prefixes a site-relative path with the base path. Next links and navigation add it on their own: use this for raw `fetch`, `<a>`, `next/image` sources and public files. */
export function withBasePath(path: string): string {
  return `${env.NEXT_PUBLIC_BASE_PATH}${path}`;
}
