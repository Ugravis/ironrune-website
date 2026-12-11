import type { DeviceClass, PageViewCreate } from "@ironrune/shared";
import { createHmac } from "node:crypto";
import type { Database } from "../db/client.js";
import { pageViews } from "../db/schema/index.js";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|curl|wget|python|axios|node-fetch|go-http/i;

export function isBot(userAgent: string): boolean {
  return userAgent.trim() === "" || BOT.test(userAgent);
}

export function deviceClass(userAgent: string): DeviceClass {
  if (/ipad|tablet|kindle|silk/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|ipod|android/i.test(userAgent)) return "mobile";
  return "desktop";
}

/** External referrer host, or null (own site, invalid, missing). */
export function referrerHost(referrer: string | undefined, siteHosts: string[]): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    return siteHosts.includes(host) ? null : host;
  } catch {
    return null;
  }
}

/** Daily-rotating anonymous id: same visitor, same day, same hash; nothing links two days. */
export function visitorHash(salt: string, ip: string, userAgent: string, day: string): string {
  return createHmac("sha256", salt).update(`${day}|${ip}|${userAgent}`).digest("hex").slice(0, 32);
}

export interface AnalyticsOptions {
  /** Secret mixed into visitor hashes. */
  salt: string;
  /** Hosts of the website itself: not counted as referrers. */
  siteHosts: string[];
}

export interface PageViewContext {
  ip: string;
  userAgent: string;
  now?: Date;
}

/** Returns false when the hit is ignored (bot, admin page). */
export async function recordPageView(
  db: Database,
  opts: AnalyticsOptions,
  input: PageViewCreate,
  ctx: PageViewContext,
): Promise<boolean> {
  if (isBot(ctx.userAgent) || input.path === "/admin" || input.path.startsWith("/admin/")) return false;
  const now = ctx.now ?? new Date();
  await db.insert(pageViews).values({
    path: input.path,
    locale: input.locale,
    referrerHost: referrerHost(input.referrer, opts.siteHosts),
    device: deviceClass(ctx.userAgent),
    visitorHash: visitorHash(opts.salt, ctx.ip, ctx.userAgent, now.toISOString().slice(0, 10)),
    createdAt: now,
  });
  return true;
}
