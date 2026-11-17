import { metadataResponse, preflight } from "@/lib/oauth/http";
import { protectedResourceMetadata } from "@/lib/oauth/metadata";

/** RFC 9728 Protected Resource Metadata (root form). */
export function GET(): Response {
  return metadataResponse(protectedResourceMetadata());
}

export const OPTIONS = preflight;
