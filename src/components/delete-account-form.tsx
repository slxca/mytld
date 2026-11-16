"use client";

import { useActionState, useState } from "react";
import { type DeleteState, deleteAccount } from "@/app/dashboard/account/actions";
import { toast } from "@/components/ui/toast";

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<DeleteState, FormData>(async (prev, form) => {
    const r = await deleteAccount(prev, form);
    if (r.error) toast.error("Couldn't delete account", r.error);
    return r;
  }, {});
  const [value, setValue] = useState("");
  const match = value.trim().toLowerCase() === email.toLowerCase();

  return (
    <form action={action} className="mt-4 max-w-sm">
      <label htmlFor="confirm" className="text-sm text-muted">
        Type <span className="font-mono text-fg">{email}</span> to confirm.
      </label>
      <input
        id="confirm"
        name="confirm"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        className="mt-2 h-11 w-full rounded-md border border-line bg-surface px-3.5 font-mono text-sm outline-none focus:border-rose-400/60"
      />
      {state.error && <p className="mt-2 text-sm text-rose-300">{state.error}</p>}
      <button
        disabled={!match || pending}
        className="mt-3 h-10 rounded-md border border-rose-400/40 bg-rose-500/10 px-4 text-sm font-medium text-rose-200 transition-colors enabled:hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? "Deleting…" : "Delete my account permanently"}
      </button>
    </form>
  );
}
