/**
 * Client IP behind exactly one trusted reverse proxy (Traefik in Coolify).
 * Never trust the *first* X-Forwarded-For entry: the client controls it. Traefik sets
 * X-Real-Ip and appends the peer address as the *last* X-Forwarded-For entry.
 */
export function clientIp(h: Headers): string {
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  const xff = h.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "local";
}
