"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState, useTransition } from "react";
import { updateMyName } from "@/lib/admin/actions/settings";
import { getBrowserClient } from "@/lib/supabase/browser";
import { Field } from "@/components/admin/ui";
import { toast } from "@/components/admin/toast";

export function NameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => toast.result(await updateMyName(name)));
      }}
    >
      <Field label="Name" htmlFor="acc-name">
        <input id="acc-name" className="admin-input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
      </Field>
      <button type="submit" className="admin-btn-secondary" disabled={pending}>
        Save name
      </button>
    </form>
  );
}

type Factor = { id: string; friendly_name?: string; status: string; created_at: string };

/** TOTP (authenticator app) enrolment using Supabase Auth MFA. Secrets never touch our server. */
export function MfaManager() {
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [enrol, setEnrol] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await getBrowserClient().auth.mfa.listFactors();
    if (error) return toast.error("Could not load verification settings.");
    setFactors((data?.totp ?? []) as Factor[]);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const start = async () => {
    setBusy(true);
    const sb = getBrowserClient();
    // Remove abandoned, unverified attempts first.
    for (const f of factors ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (error || !data) return toast.error(error?.message ?? "Could not start set-up.");
    setEnrol({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };

  const verify = async () => {
    if (!enrol) return;
    setBusy(true);
    const sb = getBrowserClient();
    const { data: challenge, error: cErr } = await sb.auth.mfa.challenge({ factorId: enrol.id });
    if (cErr || !challenge) {
      setBusy(false);
      return toast.error("Could not verify. Try again.");
    }
    const { error } = await sb.auth.mfa.verify({ factorId: enrol.id, challengeId: challenge.id, code: code.trim() });
    setBusy(false);
    if (error) return toast.error("That code is not valid. Check the time on your phone and try again.");
    toast.success("Two-step verification is now on");
    setEnrol(null);
    setCode("");
    void load();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Turn off two-step verification for this authenticator? Your account will be protected by password only.")) return;
    const { error } = await getBrowserClient().auth.mfa.unenroll({ factorId: id });
    if (error) return toast.error("Could not remove it. Sign in again with your authenticator code first.");
    toast.success("Authenticator removed");
    void load();
  };

  const verified = (factors ?? []).filter((f) => f.status === "verified");
  return (
    <div className="space-y-4 text-sm">
      <p className="text-admin-muted">Protect your account with a code from an authenticator app (e.g. Google Authenticator, Microsoft Authenticator, 1Password) in addition to your password. Strongly recommended for Super Administrators.</p>
      {factors === null ? (
        <p className="text-admin-muted">Loading…</p>
      ) : verified.length > 0 ? (
        <ul className="space-y-2">
          {verified.map((f) => (
            <li key={f.id} className="flex items-center justify-between rounded-md border border-admin-border p-3">
              <span>
                <span className="font-medium text-emerald-600">On</span> · {f.friendly_name || "Authenticator app"}
              </span>
              <button type="button" className="admin-btn-ghost h-8 text-red-600" onClick={() => void remove(f.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : enrol ? (
        <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
          <img src={enrol.qr} alt="QR code to scan with your authenticator app" className="h-44 w-44 rounded bg-white p-2" />
          <div className="space-y-3">
            <p>1. Scan the QR code with your authenticator app, or enter this key manually:</p>
            <p className="font-mono text-xs break-all">{enrol.secret}</p>
            <Field label="2. Enter the 6-digit code shown in the app" htmlFor="mfa-code">
              <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="admin-input w-36 font-mono tracking-widest" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </Field>
            <button type="button" className="admin-btn-primary" disabled={busy || code.length !== 6} onClick={() => void verify()}>
              Verify and turn on
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="admin-btn-primary" disabled={busy} onClick={() => void start()}>
          Set up an authenticator app
        </button>
      )}
    </div>
  );
}
