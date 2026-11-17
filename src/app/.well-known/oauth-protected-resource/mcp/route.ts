import { metadataResponse, preflight } from "@/lib/oauth/http";
import { protectedResourceMetadata } from "@/lib/oauth/metadata";

/** RFC 9728 Protected Resource Metadata for https://mytld.dev/mcp (path-suffixed form). */
export function GET(): Response {
  return metadataResponse(protectedResourceMetadata());
}

export const OPTIONS = preflight;
