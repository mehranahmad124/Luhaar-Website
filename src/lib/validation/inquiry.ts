import { z } from "zod";

export const INQUIRY_TYPE_VALUES = ["general", "product", "wholesale", "distribution", "custom_forging"] as const;

export const ATTACHMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
/** Kept under typical serverless request limits (Vercel: 4.5 MB). */
export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Shared by the browser form (React Hook Form) and the server route. */
export const inquirySchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address").max(254),
  company: optionalText(160),
  country: z.string().trim().min(2, "Please enter your country").max(80),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s().-]*$/, "Please use digits, spaces and + only")
    .optional()
    .transform((v) => (v ? v : undefined)),
  inquiryType: z.enum(INQUIRY_TYPE_VALUES, { errorMap: () => ({ message: "Please choose an inquiry type" }) }),
  productName: optionalText(160),
  productReference: optionalText(60),
  quantity: optionalText(80),
  message: z.string().trim().min(10, "Please tell us a little more (at least 10 characters)").max(5000),
  privacyConsent: z.literal(true, { errorMap: () => ({ message: "Please confirm you have read the privacy policy" }) }),
  // Honeypot: real visitors never see or fill this field.
  website: z.string().max(0).optional(),
  // Time the form was rendered (ms since epoch) — submissions that are too fast are likely bots.
  startedAt: z.coerce.number().int().positive().optional(),
});

export type InquiryInput = z.input<typeof inquirySchema>;
export type InquiryData = z.output<typeof inquirySchema>;

/** Validates an uploaded file by declared type, size and magic bytes. */
export function validateAttachment(file: { type: string; size: number; name: string }, head: Uint8Array): string | null {
  if (file.size === 0) return null;
  if (file.size > MAX_ATTACHMENT_BYTES) return "Attachments must be 4 MB or smaller.";
  if (!(ATTACHMENT_TYPES as readonly string[]).includes(file.type)) return "Attachments must be a JPG, PNG, WebP image or a PDF.";
  if (!matchesMagicBytes(file.type, head)) return "The attachment does not appear to be a valid file of that type.";
  return null;
}

export function matchesMagicBytes(type: string, b: Uint8Array): boolean {
  const starts = (...bytes: number[]) => bytes.every((v, i) => b[i] === v);
  switch (type) {
    case "image/jpeg":
      return starts(0xff, 0xd8, 0xff);
    case "image/png":
      return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/webp":
      return starts(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
    case "image/avif":
      return b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70;
    case "application/pdf":
      return starts(0x25, 0x50, 0x44, 0x46);
    default:
      return false;
  }
}

export function safeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.normalize("NFKD").replace(/[^\w.-]+/g, "_").replace(/_+/g, "_").slice(-100);
  return cleaned || "file";
}
