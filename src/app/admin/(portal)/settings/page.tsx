import { requirePermission } from "@/lib/auth/session";
import { chatgptHelperSettings, chatgptInstructionContext, mediaByIds } from "@/lib/admin/queries";
import { DEFAULT_ANALYTICS, DEFAULT_BRANDING, DEFAULT_BUSINESS, DEFAULT_PREFERENCES } from "@/lib/data/defaults";
import { isEmailConfigured } from "@/lib/email";
import type { InquirySettings } from "@/lib/types";
import { PageHeader } from "@/components/admin/ui";
import { SettingsForms } from "@/components/admin/settings-forms";
import { ReplaceSiteText } from "@/components/admin/replace-text";

export const metadata = { title: "Website settings" };

const DEFAULT_INQUIRY: InquirySettings = {
  recipient_email: DEFAULT_BUSINESS.email,
  notify_on_new: true,
  send_acknowledgment: false,
  acknowledgment_subject: "We have received your inquiry",
  acknowledgment_body: "Thank you for contacting Craftvik. We have received your message and will reply by email.",
};

export default async function SettingsPage() {
  const session = await requirePermission("settings.read");
  const { data } = await session.db.from("site_settings").select("key, value");
  const get = <T,>(key: string, fallback: T): T => ({ ...fallback, ...((data ?? []).find((r) => r.key === key)?.value ?? {}) }) as T;
  const branding = get("branding", DEFAULT_BRANDING);
  branding.colors = { ...DEFAULT_BRANDING.colors, ...branding.colors };
  const preferences = get("preferences", DEFAULT_PREFERENCES);
  const [chatgpt, chatgptContext] = await Promise.all([chatgptHelperSettings(), chatgptInstructionContext(session.db)]);
  const media = await mediaByIds(session.db, [branding.logo_media_id, branding.alt_logo_media_id, branding.favicon_media_id, preferences.default_share_image_id]);

  return (
    <>
      <PageHeader title="Website settings" description="Business details, branding, inquiries and general preferences." crumbs={[{ label: "Website settings" }]} />
      <SettingsForms
        business={get("business", DEFAULT_BUSINESS)}
        branding={branding}
        preferences={preferences}
        analytics={get("analytics", DEFAULT_ANALYTICS)}
        inquiry={get("inquiry", DEFAULT_INQUIRY)}
        media={Object.fromEntries(media)}
        chatgpt={chatgpt}
        chatgptContext={chatgptContext}
        emailConfigured={isEmailConfigured()}
        canWrite={session.can("settings.write")}
      />
      {session.can("settings.write") && (
        <div className="mt-6">
          <ReplaceSiteText />
        </div>
      )}
    </>
  );
}
