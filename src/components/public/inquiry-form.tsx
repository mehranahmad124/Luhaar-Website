"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, History, Loader2, Paperclip } from "lucide-react";
import { inquirySchema, MAX_ATTACHMENT_BYTES, type InquiryData, type InquiryInput } from "@/lib/validation/inquiry";
import { INQUIRY_TYPES, type InquiryType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { clearDraft, cleanDraft, DRAFT_FIELDS, differsFrom, draftKey, loadDraft, saveDraft } from "@/lib/inquiry-draft";
import { QUESTION_STARTERS, toggleQuestion } from "@/lib/inquiry-starters";
import { SIZE_EVENT, withSizeLine } from "@/lib/size-guide";
import { LIST_QTY_EVENT, withItemQuantity } from "@/lib/inquiry-list";

interface Props {
  defaultType?: InquiryType;
  productName?: string;
  productReference?: string;
  allowAttachment?: boolean;
  showQuantity?: boolean;
  submitLabel?: string;
  /** Allows hiding the type select (e.g. on the custom forging page). */
  lockType?: boolean;
  /** Pre-filled message text (e.g. the products in the visitor's inquiry list). */
  defaultMessage?: string;
  /** Called after the inquiry is accepted. */
  onSent?: () => void;
}

type Status = { kind: "idle" } | { kind: "success"; reference: string; emailNote: string } | { kind: "error"; message: string };

/** One-tap answers for the quantity field; visitors can still type anything. */
const QUANTITY_PRESETS = ["1 piece", "2–10 pieces", "10–50 pieces", "50–100 pieces", "100+ pieces", "Regular orders"];

export function InquiryForm({ defaultType = "general", productName, productReference, allowAttachment = true, showQuantity = true, submitLabel = "Send Inquiry", lockType, defaultMessage, onSent }: Props) {
  const formId = useId();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const [startedAt] = useState(() => Date.now());

  const [defaults] = useState<InquiryInput>(() => ({
    inquiryType: defaultType,
    productName: productName ?? "",
    productReference: productReference ?? "",
    message: defaultMessage ?? "",
    website: "",
  } as InquiryInput));
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setFocus,
    setValue,
    getValues,
    watch,
  } = useForm<InquiryInput, unknown, InquiryData>({
    resolver: zodResolver(inquirySchema),
    defaultValues: defaults,
    shouldFocusError: true,
  });

  const quantity = watch("quantity");
  const message = watch("message");

  // Unsent text is kept in this tab (see inquiry-draft.ts) and offered back on return.
  const draftKeyRef = useRef<string | null>(null);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const key = draftKey(window.location.pathname);
    draftKeyRef.current = key;
    const draft = loadDraft(key);
    if (draft && differsFrom(draft, defaults)) {
      for (const f of DRAFT_FIELDS) {
        const v = draft[f];
        if (v === undefined) continue;
        if (f === "inquiryType" && (lockType || !INQUIRY_TYPES.some((t) => t.value === v))) continue;
        setValue(f, v as never);
      }
      setRestored(true);
    }
    const sub = watch((values) => {
      const d = cleanDraft(values);
      saveDraft(key, differsFrom(d, defaults) ? d : {});
    });
    return () => sub.unsubscribe();
  }, [defaults, lockType, setValue, watch]);

  // Name every field: reset() alone leaves fields without a default (name, email…) as they are.
  const clearedValues = () => ({ ...Object.fromEntries(DRAFT_FIELDS.map((k) => [k, ""])), ...defaults }) as InquiryInput;

  const startOver = () => {
    if (draftKeyRef.current) clearDraft(draftKeyRef.current);
    reset(clearedValues());
    setRestored(false);
  };

  // A size chosen in the size guide on the same page goes into the message.
  useEffect(() => {
    const onSize = (e: Event) => {
      const line = (e as CustomEvent<string>).detail;
      if (typeof line === "string") setValue("message", withSizeLine(getValues("message") ?? "", line), { shouldDirty: true });
    };
    // A quantity typed beside a piece in the inquiry list updates that piece's line.
    const onQty = (e: Event) => {
      const d = (e as CustomEvent<{ sku: string; qty: string }>).detail;
      if (!d || typeof d.sku !== "string") return;
      const current = getValues("message") ?? "";
      const next = withItemQuantity(current, d.sku, String(d.qty ?? ""));
      if (next !== current) setValue("message", next, { shouldDirty: true });
    };
    window.addEventListener(SIZE_EVENT, onSize);
    window.addEventListener(LIST_QTY_EVENT, onQty);
    return () => {
      window.removeEventListener(SIZE_EVENT, onSize);
      window.removeEventListener(LIST_QTY_EVENT, onQty);
    };
  }, [getValues, setValue]);

  useEffect(() => {
    if (status.kind === "success") successRef.current?.focus();
  }, [status]);

  const onSubmit = async (data: InquiryData) => {
    setStatus({ kind: "idle" });
    const file = fileRef.current?.files?.[0];
    if (file && file.size > MAX_ATTACHMENT_BYTES) {
      setFileError("Attachments must be 4 MB or smaller.");
      return;
    }
    const body = new FormData();
    for (const [k, v] of Object.entries(data)) if (v !== undefined && v !== null) body.append(k, String(v));
    body.set("startedAt", String(startedAt));
    body.set("sourcePath", window.location.pathname);
    if (file) body.append("attachment", file);
    try {
      const res = await fetch("/api/inquiries", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { reference?: string; error?: string; emailNote?: string; fieldErrors?: Record<string, string> };
      if (!res.ok || !json.reference) {
        setStatus({ kind: "error", message: json.error ?? "We could not send your inquiry. Please try again, or email us directly." });
        return;
      }
      setStatus({ kind: "success", reference: json.reference, emailNote: json.emailNote ?? "" });
      reset(clearedValues());
      if (draftKeyRef.current) clearDraft(draftKeyRef.current);
      setRestored(false);
      if (fileRef.current) fileRef.current.value = "";
      onSent?.();
    } catch {
      setStatus({ kind: "error", message: "Network error — please check your connection and try again." });
    }
  };

  if (status.kind === "success") {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="border border-line bg-soft-white p-8 text-center outline-none">
        <CheckCircle2 className="mx-auto h-10 w-10 text-bronze-strong" aria-hidden />
        <h3 className="mt-4 font-serif text-2xl text-charcoal">Thank you — your inquiry has been received</h3>
        <p className="mt-3 text-sm text-stone">
          Your reference is <strong className="font-semibold text-charcoal">{status.reference}</strong>. Please quote it if you contact us about this inquiry.
        </p>
        {status.emailNote && <p className="mt-2 text-sm text-stone">{status.emailNote}</p>}
        <button type="button" className="btn-outline mt-6" onClick={() => setStatus({ kind: "idle" })}>
          Send another inquiry
        </button>
      </div>
    );
  }

  const field = (name: keyof InquiryInput) => ({
    id: `${formId}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${formId}-${name}-error` : undefined,
  });
  const err = (name: keyof InquiryInput) =>
    errors[name] ? (
      <p id={`${formId}-${name}-error`} className="mt-1.5 text-sm text-red-800">
        {String(errors[name]?.message)}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit(onSubmit, () => setStatus({ kind: "idle" }))} noValidate className="space-y-5" aria-describedby={`${formId}-required`}>
      <p id={`${formId}-required`} className="text-xs text-stone">
        Fields marked <span aria-hidden>*</span>
        <span className="sr-only">with an asterisk</span> are required.
      </p>

      {restored && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-l-2 border-bronze bg-sandstone/40 px-4 py-2 text-sm text-iron">
          <span className="inline-flex items-center gap-2">
            <History className="h-4 w-4 text-bronze-strong" aria-hidden /> We kept what you typed earlier.
          </span>
          <button type="button" onClick={startOver} className="inline-flex min-h-11 items-center text-charcoal underline underline-offset-4 hover:text-bronze-strong">
            Start over
          </button>
        </div>
      )}

      {status.kind === "error" && (
        <div role="alert" className="border-l-2 border-red-800 bg-red-50 px-4 py-3 text-sm text-red-900">
          {status.message}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${formId}-fullName`} className="field-label">
            Full name <span aria-hidden>*</span>
          </label>
          <input {...register("fullName")} {...field("fullName")} autoComplete="name" className="field-input" />
          {err("fullName")}
        </div>
        <div>
          <label htmlFor={`${formId}-email`} className="field-label">
            Email address <span aria-hidden>*</span>
          </label>
          <input {...register("email")} {...field("email")} type="email" autoComplete="email" inputMode="email" className="field-input" />
          {err("email")}
        </div>
        <div>
          <label htmlFor={`${formId}-company`} className="field-label">
            Company <span className="font-normal text-stone">(optional)</span>
          </label>
          <input {...register("company")} {...field("company")} autoComplete="organization" className="field-input" />
          {err("company")}
        </div>
        <div>
          <label htmlFor={`${formId}-country`} className="field-label">
            Country <span aria-hidden>*</span>
          </label>
          <input {...register("country")} {...field("country")} autoComplete="country-name" className="field-input" />
          {err("country")}
        </div>
        <div>
          <label htmlFor={`${formId}-phone`} className="field-label">
            Telephone <span className="font-normal text-stone">(optional)</span>
          </label>
          <input {...register("phone")} {...field("phone")} type="tel" autoComplete="tel" className="field-input" />
          {err("phone")}
        </div>
        <div className={cn(lockType && "sr-only")}>
          <label htmlFor={`${formId}-inquiryType`} className="field-label">
            Inquiry type <span aria-hidden>*</span>
          </label>
          <select {...register("inquiryType")} {...field("inquiryType")} className="field-input">
            {INQUIRY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {err("inquiryType")}
        </div>
        <div>
          <label htmlFor={`${formId}-productName`} className="field-label">
            Product name <span className="font-normal text-stone">(optional)</span>
          </label>
          <input {...register("productName")} {...field("productName")} className="field-input" />
        </div>
        <div>
          <label htmlFor={`${formId}-productReference`} className="field-label">
            Product reference <span className="font-normal text-stone">(optional)</span>
          </label>
          <input {...register("productReference")} {...field("productReference")} className="field-input" />
        </div>
        {showQuantity && (
          <div className="sm:col-span-2">
            <label htmlFor={`${formId}-quantity`} className="field-label">
              Quantity required <span className="font-normal text-stone">(optional)</span>
            </label>
            <input {...register("quantity")} {...field("quantity")} placeholder="e.g. 1 piece, 50 units per month" className="field-input" />
            <div role="group" aria-label="Common quantities" className="mt-2 flex flex-wrap gap-2">
              {QUANTITY_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={quantity === q}
                  onClick={() => setValue("quantity", getValues("quantity") === q ? "" : q, { shouldDirty: true })}
                  className="min-h-9 border border-line px-3 text-xs text-iron transition-colors hover:border-iron aria-pressed:border-iron aria-pressed:bg-iron aria-pressed:text-soft-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <label htmlFor={`${formId}-message`} className="field-label">
          Message <span aria-hidden>*</span>
        </label>
        <textarea {...register("message")} {...field("message")} rows={6} className="field-input min-h-36 resize-y" />
        {err("message")}
        <div className="mt-2">
          <p id={`${formId}-starters`} className="text-xs text-stone">
            Add a question:
          </p>
          <div role="group" aria-labelledby={`${formId}-starters`} className="mt-1.5 flex flex-wrap gap-2">
            {QUESTION_STARTERS.map((q) => (
              <button
                key={q.label}
                type="button"
                aria-pressed={(message ?? "").includes(q.text)}
                onClick={() => setValue("message", toggleQuestion(getValues("message") ?? "", q.text), { shouldDirty: true, shouldValidate: Boolean(errors.message) })}
                className="min-h-9 border border-line px-3 text-xs text-iron transition-colors hover:border-iron aria-pressed:border-iron aria-pressed:bg-iron aria-pressed:text-soft-white"
              >
                <span aria-hidden>{(message ?? "").includes(q.text) ? "✓ " : "+ "}</span>
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {allowAttachment && (
        <div>
          <label htmlFor={`${formId}-attachment`} className="field-label">
            Reference file <span className="font-normal text-stone">(optional — JPG, PNG, WebP or PDF, up to 4 MB)</span>
          </label>
          <div className="flex items-center gap-3">
            <Paperclip className="h-4 w-4 text-bronze" aria-hidden />
            <input
              ref={fileRef}
              id={`${formId}-attachment`}
              name="attachment"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              aria-invalid={fileError ? true : undefined}
              aria-describedby={fileError ? `${formId}-attachment-error` : undefined}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setFileError(f && f.size > MAX_ATTACHMENT_BYTES ? "Attachments must be 4 MB or smaller." : null);
              }}
              className="block w-full text-sm text-stone file:mr-3 file:min-h-10 file:cursor-pointer file:border file:border-iron/60 file:bg-transparent file:px-4 file:text-sm file:text-charcoal hover:file:bg-sandstone/60"
            />
          </div>
          {fileError && (
            <p id={`${formId}-attachment-error`} className="mt-1.5 text-sm text-red-800">
              {fileError}
            </p>
          )}
        </div>
      )}

      {/* Honeypot — hidden from people and assistive technology */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${formId}-website`}>Leave this field empty</label>
        <input {...register("website")} id={`${formId}-website`} tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm text-iron">
          <input
            type="checkbox"
            {...register("privacyConsent")}
            aria-invalid={errors.privacyConsent ? true : undefined}
            aria-describedby={errors.privacyConsent ? `${formId}-privacyConsent-error` : undefined}
            className="h-6 w-6 shrink-0 accent-[var(--color-iron)]"
          />
          <span>
            I agree that Craftvik may use these details to reply to my inquiry, as described in the{" "}
            <Link href="/privacy-policy" className="link-underline" target="_blank">
              privacy policy
            </Link>
            . <span aria-hidden>*</span>
          </span>
        </label>
        {err("privacyConsent")}
      </div>

      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={isSubmitting} aria-disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Sending…
          </>
        ) : (
          submitLabel
        )}
      </button>
      <p className="sr-only" aria-live="polite">
        {isSubmitting ? "Sending your inquiry" : ""}
      </p>
      {Object.keys(errors).length > 0 && (
        <button type="button" className="sr-only" onClick={() => setFocus(Object.keys(errors)[0] as keyof InquiryInput)}>
          Go to first error
        </button>
      )}
    </form>
  );
}
