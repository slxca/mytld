"use client";

import { useState, useTransition } from "react";
import { decideAuthorization } from "@/app/oauth/authorize/actions";
import { Button } from "@/components/ui/primitives";

/** Allow / Deny. Navigates to whatever URL the server returns. */
export function ConsentForm({ query, appName }: { query: string; appName: string }) {
  const [pending, startTransition] = useTransition();
  const [choice, setChoice] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const decide = (allow: boolean) => {
    setChoice(allow);
    setError(null);

    startTransition(async () => {
      const result = await decideAuthorization(query, allow);

      if (result.ok) {
        window.location.assign(result.redirectTo);
      } else {
        setError(result.message);
        setChoice(null);
      }
    });
  };

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        <Button variant="brand" onClick={() => decide(true)} disabled={pending} autoFocus>
          {pending && choice === true ? "Connecting…" : `Allow ${appName}`}
        </Button>
        <Button variant="secondary" onClick={() => decide(false)} disabled={pending}>
          {pending && choice === false ? "Cancelling…" : "Deny"}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
