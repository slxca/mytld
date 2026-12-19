import { clientIp } from "@/server/client-ip";
import { isValidDomain } from "@/lib/domain";
import { getDomainDetails } from "@/server/domain-details";
import { rateLimit } from "@/server/ratelimit";

/** GET /api/domain/example.com → RDAP details for the detail sheet. */
export async function GET(req: Request, ctx: RouteContext<"/api/domain/[name]">) {
  const { name } = await ctx.params;
  const domain = decodeURIComponent(name).toLowerCase();

  if (!isValidDomain(domain)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  if (!(await rateLimit(`details:${clientIp(req.headers)}`, 30, 60))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  const details = await getDomainDetails(domain);

  if (!details) {
    return Response.json({ error: "unavailable" }, { status: 502 });
  }

  return Response.json(details, { headers: { "cache-control": "private, max-age=300" } });
}
