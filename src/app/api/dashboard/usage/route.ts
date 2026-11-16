import { auth } from "@/auth";
import { getUsage } from "@/lib/api-usage";

export const dynamic = "force-dynamic";

/** Live usage for the signed-in user's API dashboard (polled by the client). */
export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  return Response.json(await getUsage(session.user.id), { headers: { "Cache-Control": "no-store" } });
}
