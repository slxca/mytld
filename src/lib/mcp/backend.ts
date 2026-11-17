import type { DomainStatus, LookupSource } from "@mytld/engine/domain";

/** Which results a check returns. Every checked TLD is still looked up (and billed). */
export type Filter = "all" | DomainStatus;

export interface CheckRequest {
  /** Bare name without TLD, e.g. "hello". */
  name: string;

  /** TLDs without dot, e.g. ["com", "dev"]. */
  tlds: string[];

  filter: Filter;

  signal?: AbortSignal;
}

export interface CheckedDomain {
  domain: string;
  tld: string;
  status: DomainStatus;

  /** True when a registry (or delegated DNS) confirmed the status. */
  verified: boolean;

  source: LookupSource | null;
}

export interface CheckReport {
  name: string;
  filter: Filter;
  results: CheckedDomain[];

  /** tokens charged for this request. */
  cost?: number;

  /** tokens left on the account. */
  remaining?: number;
}

/**
 * Where checks run. Tools only talk to this interface; production uses the API
 * core (see lib/api/mcp-backend.ts), tests use a fake.
 */
export interface CheckBackend {
  check(request: CheckRequest): Promise<CheckReport>;
}

/** A failure the user (or the model) can act on, e.g. a missing balance. */
export class BackendError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);

    this.name = "BackendError";
    this.code = code;
  }
}
