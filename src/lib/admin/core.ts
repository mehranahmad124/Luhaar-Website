import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { ZodError } from "zod";
import { AuthorizationError, authorize, type StaffSession } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";
import type { CacheTag } from "@/lib/cache-tags";
import { createServiceClient } from "@/lib/supabase/server";
import { flattenZodErrors, type FieldErrors } from "@/lib/validation/admin";

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

/** Thrown inside actions for expected, user-facing failures. */
export class UserError extends Error {
  constructor(
    message: string,
    public fieldErrors?: FieldErrors,
  ) {
    super(message);
  }
}

/**
 * Wraps every admin mutation: authorises (server-side), runs, and converts failures into
 * safe messages. Internal error details are logged, never returned to the browser.
 */
export async function runAction<T>(permission: Permission, fn: (session: StaffSession) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    const session = await authorize(permission);
    return await fn(session);
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: error.message };
    if (error instanceof UserError) return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    if (error instanceof ZodError) return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: flattenZodErrors(error) };
    // Next.js redirect()/notFound() must propagate.
    if (error && typeof error === "object" && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_")) throw error;
    console.error("[admin-action]", error);
    return { ok: false, error: "Something went wrong while saving. Please try again." };
  }
}

/** Friendly names for columns that must be unique. */
const FIELD_LABELS: Record<string, string> = { sku: "product reference", slug: "URL slug", email: "email address", path: "address" };

/** Translate common Postgres errors into helpful messages. */
export function dbError(error: { code?: string; message: string; details?: string } | null, context: string): never {
  if (!error) throw new UserError(`${context} failed.`);
  if (error.code === "23505") {
    const field = /\((\w+)\)/.exec(error.details ?? error.message)?.[1] ?? "value";
    const label = FIELD_LABELS[field] ?? field.replace(/_/g, " ");
    throw new UserError(`That ${label} is already in use. Choose another one.`, { [field]: "Already in use" });
  }
  if (error.code === "23503") throw new UserError(`${context}: this item is still referenced elsewhere.`);
  if (error.code === "23514" || error.code === "P0001") throw new UserError(error.message);
  if (error.code === "42501") throw new UserError("You do not have permission to do that.");
  console.error(`[db] ${context}`, error);
  throw new UserError(`${context} failed. Please try again.`);
}

/**
 * Append-only audit trail (written with the service role so staff cannot forge or edit it).
 * Never include passwords, tokens or full customer messages in `details`.
 */
export async function audit(session: StaffSession | null, action: string, resourceType: string, resourceId: string | null, details: Record<string, unknown> = {}) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
    await createServiceClient()
      .from("audit_logs")
      .insert({
        actor_id: session?.user.id ?? null,
        actor_email: session?.profile.email ?? null,
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        details,
      });
  } catch (error) {
    console.error("[audit] failed to record", action, error);
  }
}

/** Invalidate cached public data and the affected routes after a change. */
export function refreshPublic(tags: CacheTag[], paths: string[] = []) {
  for (const tag of tags) revalidateTag(tag);
  for (const path of paths) revalidatePath(path);
  revalidatePath("/sitemap.xml");
}

/** Shallow diff for audit details (field names only for long text). */
export function changedFields(before: Record<string, unknown> | null, after: Record<string, unknown>): string[] {
  if (!before) return Object.keys(after);
  return Object.keys(after).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
}
