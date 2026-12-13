"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { requestPasswordReset, signIn, updatePassword, type AuthState } from "@/lib/admin/actions/auth";
import { getBrowserClient } from "@/lib/supabase/browser";
import { safeRedirectPath } from "@/lib/urls";
import { FormMessage } from "@/components/admin/auth-card";

function Submit({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button type="submit" disabled={pending} className="admin-btn-primary w-full">
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {label}
    </button>
  );
}

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage error={state?.error} message={!state?.error ? notice : undefined} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="admin-label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="admin-input" />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="admin-label">
            Password
          </label>
          <Link href="/admin/forgot-password" className="mb-1 text-xs text-admin-muted hover:text-admin-text hover:underline">
            Forgot password?
          </Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="admin-input" />
      </div>
      <Submit pending={pending} label="Sign in" />
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage error={state?.error} message={state?.message} />
      <div>
        <label htmlFor="email" className="admin-label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="admin-input" />
      </div>
      <Submit pending={pending} label="Send reset link" />
      <Link href="/admin/login" className="block text-center text-sm text-admin-muted hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage error={state?.error} />
      <div>
        <label htmlFor="password" className="admin-label">
          New password
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required className="admin-input" aria-describedby="pw-help" />
        <p id="pw-help" className="admin-help">
          At least 12 characters, including a letter and a number.
        </p>
      </div>
      <div>
        <label htmlFor="confirm" className="admin-label">
          Confirm password
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="admin-input" />
      </div>
      <Submit pending={pending} label="Save password" />
    </form>
  );
}

/** Second step of sign-in for accounts with an authenticator app enrolled. */
export function MfaChallengeForm({ next }: { next?: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const supabase = getBrowserClient();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp.find((f) => f.status === "verified");
    if (!factor) {
      setError("No authenticator is enrolled for this account.");
      setPending(false);
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    if (verifyError) {
      setError("That code is not valid. Check your authenticator app and try again.");
      setPending(false);
      return;
    }
    router.replace(safeRedirectPath(next, "/admin"));
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormMessage error={error} />
      <div>
        <label htmlFor="code" className="admin-label">
          6-digit code
        </label>
        <input
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="admin-input text-center text-lg tracking-[0.4em]"
          required
          autoFocus
        />
      </div>
      <Submit pending={pending} label="Verify" />
    </form>
  );
}
