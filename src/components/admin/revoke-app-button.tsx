"use client";

import { useTransition } from "react";
import { revokeUserApp } from "@/app/admin/actions";
import { useDialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export function RevokeAppButton({ userId, grantId, name }: { userId: string; grantId: string; name: string }) {
  const [pending, start] = useTransition();
  const { dialog, confirm } = useDialog();

  return (
    <span className="flex flex-col items-end">
      {dialog}
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          const ok = await confirm({ title: `Disconnect ${name}?`, body: "The app loses access immediately. The user can connect it again.", confirmLabel: "Disconnect", tone: "danger" });
          if (!ok) return;
          start(async () => {
            const r = await revokeUserApp(userId, grantId);
            if (r.ok) toast.success("App disconnected", name);
            else toast.error("Couldn't disconnect", r.error);
          });
        }}
        className="h-7 shrink-0 rounded border border-line px-2 text-xs text-danger/80 hover:border-danger/40 disabled:opacity-50"
      >
        Disconnect
      </button>
    </span>
  );
}
