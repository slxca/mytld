"use client";

import { useTransition } from "react";
import { revokeUserKey } from "@/app/admin/actions";
import { useDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export function RevokeKeyButton({ userId, keyId, name }: { userId: string; keyId: string; name: string }) {
  const [pending, start] = useTransition();
  const { dialog, confirm } = useDialog();

  return (
    <span className="flex flex-col items-end">
      {dialog}
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          const ok = await confirm({ title: `Revoke "${name}"?`, body: "Apps using this key stop working immediately.", confirmLabel: "Revoke", tone: "danger" });
          if (!ok) return;
          start(async () => {
            const r = await revokeUserKey(userId, keyId);
            if (r.ok) toast.success("Key revoked", name);
            else toast.error("Couldn't revoke key", r.error);
          });
        }}
        className="h-7 shrink-0 rounded border border-line px-2 text-xs text-rose-300/80 hover:border-rose-400/40 disabled:opacity-50"
      >
        Revoke
      </button>
    </span>
  );
}
