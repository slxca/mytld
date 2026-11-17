import { metadataResponse, preflight } from "@/lib/oauth/http";
import { authorizationServerMetadata } from "@/lib/oauth/metadata";

/** RFC 8414 Authorization Server Metadata. */
export function GET(): Response {
  return metadataResponse(authorizationServerMetadata());
}

export const OPTIONS = preflight;
