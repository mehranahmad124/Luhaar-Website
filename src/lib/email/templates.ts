import { INQUIRY_TYPES, type InquiryType } from "@/lib/types";
import { absoluteUrl } from "@/lib/env";

interface InquirySummary {
  reference: string;
  id: string;
  fullName: string;
  email: string;
  company?: string;
  country: string;
  phone?: string;
  inquiryType: InquiryType;
  productName?: string;
  productReference?: string;
  quantity?: string;
  message: string;
  hasAttachment: boolean;
}

const typeLabel = (t: InquiryType) => INQUIRY_TYPES.find((x) => x.value === t)?.label ?? t;

/** Plain-text emails: customer input is never interpreted as HTML. */
export function businessNotification(i: InquirySummary) {
  const lines = [
    `New ${typeLabel(i.inquiryType).toLowerCase()} — ${i.reference}`,
    "",
    `Name: ${i.fullName}`,
    `Email: ${i.email}`,
    i.company && `Company: ${i.company}`,
    `Country: ${i.country}`,
    i.phone && `Telephone: ${i.phone}`,
    i.productName && `Product: ${i.productName}`,
    i.productReference && `Product reference: ${i.productReference}`,
    i.quantity && `Quantity: ${i.quantity}`,
    i.hasAttachment && "Attachment: yes (view it in the admin portal)",
    "",
    "Message:",
    i.message,
    "",
    `Open in admin: ${absoluteUrl(`/admin/inquiries/${i.id}`)}`,
  ].filter((l): l is string => typeof l === "string");
  return { subject: `[${i.reference}] ${typeLabel(i.inquiryType)} from ${i.fullName}`, text: lines.join("\n") };
}

export function customerAcknowledgment(i: InquirySummary, subject: string, body: string, businessName: string) {
  return {
    subject: `${subject} (${i.reference})`,
    text: [`Dear ${i.fullName},`, "", body, "", `Your reference: ${i.reference}`, "", `— ${businessName}`].join("\n"),
  };
}
