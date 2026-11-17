import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, oauthClients } from "@/db";
import { TTL } from "./config";
import { OAuthError } from "./errors";
import { isAllowedRedirectUri } from "./redirect";
import { assertPublicHttpsUrl } from "./ssrf";

/**
 * OAuth clients. Two ways in:
 *
 *  - Client ID Metadata Documents (preferred by the MCP spec): the client_id is an
 *    HTTPS URL serving the client's metadata. We fetch it (SSRF-guarded) and cache it.
 *  - Dynamic Client Registration (RFC 7591), the fallback for older clients.
 *
 * Every client is public: no secrets, PKCE is mandatory.
 */

export interface OAuthClient {
  id: string;
  kind: "dcr" | "cimd";
  name: string;
  uri: string | null;
  logoUri: string | null;
  redirectUris: string[];
}

const MAX_METADATA_BYTES = 16 * 1024;
const FETCH_TIMEOUT_MS = 3000;

const httpsUrl = z.url().refine((u) => u.startsWith("https://"), "must be https");

const metadataSchema = z.object({
  client_name: z.string().trim().min(1).max(100).optional(),
  client_uri: httpsUrl.optional(),
  logo_uri: httpsUrl.optional(),
  redirect_uris: z.array(z.string()).min(1).max(20),
  token_endpoint_auth_method: z.literal("none").optional().default("none"),
  grant_types: z
    .array(z.enum(["authorization_code", "refresh_token"]))
    .optional()
    .default(["authorization_code", "refresh_token"]),
  response_types: z.array(z.literal("code")).optional().default(["code"]),
});

type ClientMetadata = z.infer<typeof metadataSchema>;

/* ── validation ── */

function parseMetadata(input: unknown): ClientMetadata {
  const parsed = metadataSchema.safeParse(input);

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.join(".") || "metadata";

    // "none" is the only auth method we support; say so instead of a generic error.
    if (field === "token_endpoint_auth_method") {
      throw new OAuthError("invalid_client_metadata", 'Only public clients are supported (token_endpoint_auth_method "none").');
    }

    throw new OAuthError("invalid_client_metadata", `Invalid ${field}: ${issue?.message ?? "invalid"}`);
  }

  const bad = parsed.data.redirect_uris.find((u) => !isAllowedRedirectUri(u));

  if (bad) {
    throw new OAuthError("invalid_redirect_uri", `Redirect URI not allowed: ${bad.slice(0, 200)}`);
  }

  return parsed.data;
}

function fallbackName(metadata: ClientMetadata, id: string): string {
  if (metadata.client_name) return metadata.client_name;

  try {
    return new URL(metadata.client_uri ?? id).hostname;
  } catch {
    return "Unnamed app";
  }
}

/* ── Dynamic Client Registration ── */

/** RFC 7591. Returns the registration response body. */
export async function registerClient(body: unknown) {
  const metadata = parseMetadata(body);
  const id = `mcp_${randomBytes(18).toString("base64url")}`;

  const client: OAuthClient = {
    id,
    kind: "dcr",
    name: fallbackName(metadata, id),
    uri: metadata.client_uri ?? null,
    logoUri: metadata.logo_uri ?? null,
    redirectUris: metadata.redirect_uris,
  };

  await db.insert(oauthClients).values(client);

  return {
    client_id: id,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: client.name,
    redirect_uris: client.redirectUris,
    token_endpoint_auth_method: "none",
    grant_types: metadata.grant_types,
    response_types: ["code"],
    ...(client.uri ? { client_uri: client.uri } : {}),
    ...(client.logoUri ? { logo_uri: client.logoUri } : {}),
  };
}

/* ── Client ID Metadata Documents ── */

export function isMetadataDocumentId(clientId: string): boolean {
  return clientId.startsWith("https://");
}

async function fetchMetadataDocument(clientId: string): Promise<ClientMetadata> {
  const url = await assertPublicHttpsUrl(clientId).catch((err: Error) => {
    throw new OAuthError("invalid_client", err.message, 401);
  });

  let res: Response;

  try {
    res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { accept: "application/json" },
    });
  } catch {
    throw new OAuthError("invalid_client", "Could not fetch the client metadata document.", 401);
  }

  if (!res.ok) {
    throw new OAuthError("invalid_client", `Client metadata document answered HTTP ${res.status}.`, 401);
  }

  const text = await readCapped(res, MAX_METADATA_BYTES);

  let json: unknown;

  try {
    json = JSON.parse(text);
  } catch {
    throw new OAuthError("invalid_client", "Client metadata document is not valid JSON.", 401);
  }

  // The document must name itself, so one URL can't impersonate another client.
  if ((json as { client_id?: unknown })?.client_id !== clientId) {
    throw new OAuthError("invalid_client", "client_id in the metadata document does not match its URL.", 401);
  }

  return parseMetadata(json);
}

async function readCapped(res: Response, limit: number): Promise<string> {
  const reader = res.body?.getReader();

  if (!reader) return "";

  const chunks: Uint8Array[] = [];
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    size += value.byteLength;

    if (size > limit) {
      await reader.cancel();
      throw new OAuthError("invalid_client", "Client metadata document is too large.", 401);
    }

    chunks.push(value);
  }

  return Buffer.concat(chunks).toString("utf8");
}

/* ── lookup ── */

/**
 * Resolves a client_id. Metadata documents are fetched on first use and refreshed
 * after a day. Throws `invalid_client` for unknown or broken clients.
 */
export async function getClient(clientId: string): Promise<OAuthClient> {
  if (!clientId || clientId.length > 500) {
    throw new OAuthError("invalid_client", "Unknown client.", 401);
  }

  const [row] = await db.select().from(oauthClients).where(eq(oauthClients.id, clientId)).limit(1);

  if (row?.kind === "dcr") {
    return toClient(row);
  }

  if (!isMetadataDocumentId(clientId)) {
    throw new OAuthError("invalid_client", "Unknown client.", 401);
  }

  const fresh = row?.fetchedAt && Date.now() - row.fetchedAt.getTime() < TTL.clientMetadata * 1000;

  if (row && fresh) {
    return toClient(row);
  }

  const metadata = await fetchMetadataDocument(clientId);

  const client: OAuthClient = {
    id: clientId,
    kind: "cimd",
    name: fallbackName(metadata, clientId),
    uri: metadata.client_uri ?? null,
    logoUri: metadata.logo_uri ?? null,
    redirectUris: metadata.redirect_uris,
  };

  const now = new Date();

  await db
    .insert(oauthClients)
    .values({ ...client, fetchedAt: now })
    .onConflictDoUpdate({
      target: oauthClients.id,
      set: { name: client.name, uri: client.uri, logoUri: client.logoUri, redirectUris: client.redirectUris, fetchedAt: now },
    });

  return client;
}

function toClient(row: typeof oauthClients.$inferSelect): OAuthClient {
  return { id: row.id, kind: row.kind, name: row.name, uri: row.uri, logoUri: row.logoUri, redirectUris: row.redirectUris };
}
