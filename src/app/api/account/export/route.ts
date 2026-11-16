import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { collectUserData } from "@/lib/user-data";

export async function GET() {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!(await rateLimit(`export:${uid}`, 10, 3600))) return Response.json({ error: "rate_limited" }, { status: 429 });

  const data = await collectUserData(uid);
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mytld-export-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
