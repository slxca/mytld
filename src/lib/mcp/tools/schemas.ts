import { ALL_TLDS } from "@mytld/engine/tlds";
import { z } from "zod";

/** Upper bound per call. The hosted API may enforce a lower one. */
export const MAX_TLDS = 100;

const SUPPORTED = new Set(ALL_TLDS);

export const filterSchema = z
  .enum(["all", "available", "taken", "unknown"])
  .default("all")
  .describe("Which results to return. All TLDs are checked either way.");

export const tldListSchema = z
  .array(z.string().transform((t) => t.trim().toLowerCase().replace(/^\./, "")))
  .min(1)
  .max(MAX_TLDS)
  .refine((tlds) => tlds.every((t) => SUPPORTED.has(t)), { message: "Unsupported TLD. Call list_tlds to see supported endings." })
  .transform((tlds) => [...new Set(tlds)]);

export const resultSchema = z.object({
  domain: z.string(),
  tld: z.string(),
  status: z.enum(["available", "taken", "unknown"]),
  verified: z.boolean(),
  source: z.string().nullable(),
});

export const reportShape = {
  name: z.string(),
  filter: z.string(),
  results: z.array(resultSchema),
  cost: z.number().optional().describe("Tokens charged."),
  remaining: z.number().optional().describe("Tokens left."),
};
