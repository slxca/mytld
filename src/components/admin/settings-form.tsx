"use client";

import { useActionState, useTransition } from "react";
import { purgeNow, type SettingsState, updateSettings } from "@/app/admin/actions";
import { toast } from "@/components/ui/toast";
import type { Settings } from "@/lib/settings";

const inputCls =
  "h-9 w-36 rounded-md border border-line bg-bg px-3 text-right font-mono text-sm tabular-nums outline-none focus:border-brand/60";

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
      <div className="min-w-0 max-w-[28rem]">
        <p className="text-sm text-fg">{label}</p>
        <p className="mt-0.5 text-xs leading-5 text-faint">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function Toggle({ name, defaultChecked }: { name: string; defaultChecked: boolean }) {
  return (
    <label className="relative inline-flex cursor-pointer items-center">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="h-6 w-11 rounded-full border border-line bg-raised transition-colors peer-checked:border-brand/40 peer-checked:bg-brand/30 peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40" />
      <span className="absolute left-1 top-1 h-4 w-4 rounded-full bg-faint transition-transform peer-checked:translate-x-5 peer-checked:bg-brand" />
    </label>
  );
}

function NumberInput({ name, value, suffix }: { name: string; value: number; suffix?: string }) {
  return (
    <span className="flex items-center gap-2">
      <input name={name} defaultValue={value} inputMode="numeric" className={inputCls} />
      {suffix && <span className="w-10 text-xs text-faint">{suffix}</span>}
    </span>
  );
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const [, action, pending] = useActionState<SettingsState, FormData>(async (prev, form) => {
    try {
      const r = await updateSettings(prev, form);
      if (r.ok) toast.success("Settings saved");
      else toast.error("Couldn't save settings", r.error);
      return r;
    } catch {
      toast.error("Couldn't save settings", "Please try again.");
      return { error: "failed" };
    }
  }, {});

  return (
    <form action={action}>
      <p className="eyebrow">Access</p>
      <div className="mt-2 divide-y divide-line border-y border-line">
        <Row label="Public API" hint="Turn off to answer every API request with 503. Keys and balances stay untouched.">
          <Toggle name="apiEnabled" defaultChecked={settings.apiEnabled} />
        </Row>
        <Row label="New sign-ups" hint="Turn off to stop new accounts from being created. Existing users can still sign in.">
          <Toggle name="signupsEnabled" defaultChecked={settings.signupsEnabled} />
        </Row>
      </div>

      <p className="eyebrow mt-10">API limits</p>
      <div className="mt-2 divide-y divide-line border-y border-line">
        <Row label="Tokens for new accounts" hint="Starting balance of every new account. Existing balances don't change.">
          <NumberInput name="defaultCredits" value={settings.defaultCredits} suffix="tokens" />
        </Row>
        <Row label="Rate limit" hint="Requests per minute per account. Can be overridden per user.">
          <NumberInput name="apiRateLimit" value={settings.apiRateLimit} suffix="/min" />
        </Row>
        <Row label="TLDs per request" hint="Maximum number of endings in one API request (1–500).">
          <NumberInput name="maxTldsPerRequest" value={settings.maxTldsPerRequest} suffix="max" />
        </Row>
      </div>

      <p className="eyebrow mt-10">Data retention</p>
      <div className="mt-2 divide-y divide-line border-y border-line">
        <Row label="API request log" hint="Deleted automatically after this many days (7–365). Shown in the privacy policy.">
          <NumberInput name="apiLogRetentionDays" value={settings.apiLogRetentionDays} suffix="days" />
        </Row>
        <Row label="Admin audit log" hint="Deleted automatically after this many days (30–1095). Shown in the privacy policy.">
          <NumberInput name="auditLogRetentionDays" value={settings.auditLogRetentionDays} suffix="days" />
        </Row>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          disabled={pending}
          className="h-10 rounded-md bg-brand px-5 text-sm font-medium text-brand-ink transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}

export function PurgeButton() {
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              const r = await purgeNow();
              if (r.ok) toast.success("Expired data purged", `Deleted ${r.detail}.`);
              else toast.error("Purge failed", r.error);
            } catch {
              toast.error("Purge failed", "Please try again.");
            }
          })
        }
        className="h-9 rounded-md border border-line px-3 text-sm text-muted hover:border-line-strong hover:text-fg disabled:opacity-50"
      >
        {pending ? "Purging…" : "Purge expired data now"}
      </button>
    </div>
  );
}
