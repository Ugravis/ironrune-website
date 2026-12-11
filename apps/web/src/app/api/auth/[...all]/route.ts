import type { NextRequest } from "next/server";
import { serverApiUrl } from "@/lib/api";

// Better Auth runs in the API: proxying it keeps the session cookie first-party on the site origin.

/** Hop-by-hop or rewritten by fetch: never copied between the two legs. */
const DROPPED = ["host", "connection", "content-length", "content-encoding", "transfer-encoding"];

async function forward(req: NextRequest): Promise<Response> {
  const headers = new Headers(req.headers);
  for (const name of DROPPED) headers.delete(name);

  const res = await fetch(`${serverApiUrl}${req.nextUrl.pathname}${req.nextUrl.search}`, {
    method: req.method,
    headers,
    body: req.method === "GET" ? undefined : await req.text(),
    redirect: "manual",
    cache: "no-store",
  });

  const out = new Headers(res.headers);
  for (const name of DROPPED) out.delete(name);
  return new Response(res.body, { status: res.status, headers: out });
}

export { forward as GET, forward as POST };
