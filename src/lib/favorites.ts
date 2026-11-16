/** Shared favorite types + normalisation (client + server). */
import { isValidDomain } from "./domain";

export type FavoriteKind = "domain" | "tld";
export interface FavoriteItem {
  kind: FavoriteKind;
  value: string;
}

export const favKey = (f: FavoriteItem) => `${f.kind}:${f.value}`;

export function normalizeFavorite(f: unknown): FavoriteItem | null {
  if (!f || typeof f !== "object") return null;
  const { kind, value } = f as Record<string, unknown>;
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase().replace(/^\./, "");
  if (kind === "domain" && isValidDomain(v)) return { kind, value: v };
  if (kind === "tld" && /^[a-z0-9-]{2,63}$/.test(v)) return { kind, value: v };
  return null;
}
