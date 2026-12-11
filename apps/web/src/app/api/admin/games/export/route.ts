import { adminGamesExportQuerySchema } from "@ironrune/shared";
import { type NextRequest, NextResponse } from "next/server";
import { adminFetch } from "@/lib/admin-api";

/** Streams the games CSV from the API with the visitor's admin session (the API sets the file name). */
export async function GET(req: NextRequest) {
  const query = adminGamesExportQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!query.success) return NextResponse.json({ message: "Invalid filters" }, { status: 400 });

  const search = new URLSearchParams({ outcome: query.data.outcome });
  if (query.data.tag) search.set("tag", query.data.tag);
  const res = await adminFetch(`/games/export?${search}`);
  if (res.status === 401) return NextResponse.redirect(new URL("/admin/login", req.url));
  if (!res.ok) return new NextResponse(null, { status: res.status });

  const headers = new Headers({ "cache-control": "no-store" });
  for (const name of ["content-type", "content-disposition"]) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(res.body, { status: 200, headers });
}
