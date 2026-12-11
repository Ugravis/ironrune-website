import type { DeviceClass, TrafficReport } from "@ironrune/shared";
import { sql } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { num, periodBounds, type Row } from "./period.js";

const TOP = 10;

export async function getTrafficReport(db: Database, days: number, timezone: string): Promise<TrafficReport> {
  const { start, previousStart, series, localDay } = periodBounds(days, timezone);
  const day = localDay(sql`created_at`);
  const inWindow = sql`created_at >= ${start}`;

  const [[totals], daily, topPages, referrers, devices, locales] = await Promise.all([
    db.execute<Row>(sql`
      select
        count(*) filter (where ${inWindow}) as views,
        count(*) filter (where created_at < ${start}) as previous_views,
        count(distinct (${day}, visitor_hash)) filter (where ${inWindow}) as visits,
        count(distinct (${day}, visitor_hash)) filter (where created_at < ${start}) as previous_visits
      from page_views where created_at >= ${previousStart}
    `),
    db.execute<Row>(sql`
      with days as (${series})
      select to_char(d.day, 'YYYY-MM-DD') as day, count(v.id) as views, count(distinct v.visitor_hash) as visits
      from days d left join page_views v on ${localDay(sql`v.created_at`)} = d.day
      group by d.day order by d.day
    `),
    db.execute<Row>(sql`
      select path, count(*) as views, count(distinct (${day}, visitor_hash)) as visits
      from page_views where ${inWindow} group by path order by views desc, path limit ${TOP}
    `),
    db.execute<Row>(sql`
      select referrer_host as host, count(*) as views
      from page_views where ${inWindow} and referrer_host is not null
      group by 1 order by 2 desc, 1 limit ${TOP}
    `),
    db.execute<Row>(sql`select device, count(*) as views from page_views where ${inWindow} group by 1 order by 2 desc`),
    db.execute<Row>(sql`select locale, count(*) as views from page_views where ${inWindow} group by 1 order by 2 desc`),
  ]);

  return {
    days,
    totals: {
      views: num(totals?.views),
      visits: num(totals?.visits),
      previousViews: num(totals?.previous_views),
      previousVisits: num(totals?.previous_visits),
    },
    daily: daily.map((r) => ({ day: String(r.day), views: num(r.views), visits: num(r.visits) })),
    topPages: topPages.map((r) => ({ path: String(r.path), views: num(r.views), visits: num(r.visits) })),
    referrers: referrers.map((r) => ({ host: String(r.host), views: num(r.views) })),
    devices: devices.map((r) => ({ device: r.device as DeviceClass, views: num(r.views) })),
    locales: locales.map((r) => ({ locale: String(r.locale), views: num(r.views) })),
  };
}
