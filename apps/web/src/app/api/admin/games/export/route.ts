import { adminGamesExportQuerySchema } from "@ironrune/shared";
import { type NextRequest, NextResponse } from "next/server";
import { withBasePath } from "@/env";
import { adminFetch } from "@/lib/admin-api";

/** Streams the games CSV from the API with the visitor's admin session (the API sets the file name). */
export async function GET(req: NextRequest) {
  const query = adminGamesExportQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!query.success) return NextResponse.json({ message: "Invalid filters" }, { status: 400 });

  const search = new URLSearchParams({ outcome: query.data.outcome });
  if (query.data.tag) search.set("tag", query.data.tag);
  const res = await adminFetch(`/games/export?${search}`);
  // Relative Location: behind a proxy `req.url` carries the container host, not the public one.
  if (res.status === 401) return new NextResponse(null, { status: 307, headers: { location: withBasePath("/admin/login") } });
  if (!res.ok) return new NextResponse(null, { status: res.status });

  const headers = new Headers({ "cache-control": "no-store" });
  for (const name of ["content-type", "content-disposition"]) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(res.body, { status: 200, headers });
}
