"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/lib/admin/actions/settings";
import type { AnalyticsSettings, BrandColors, BrandingSettings, BusinessSettings, InquirySettings, PreferenceSettings } from "@/lib/types";
import { PRODUCT_SORTS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { matchingPreset, THEME_PRESETS } from "@/lib/theme";
import { Card, Field, Notice } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

type Img = { id: string; path: string; alt_text: string };
const TABS = ["Business", "Branding", "Inquiries", "Preferences", "Analytics"] as const;

function useSave(key: string) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const save = (value: unknown) =>
    start(async () => {
      const r = await saveSettings(key, value);
      toast.result(r);
      setErrors(r.ok ? {} : (r.fieldErrors ?? {}));
    });
  return { errors, pending, save };
}

function Text({ id, label, value, onChange, error, help, type = "text", max }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; help?: string; type?: string; max?: number }) {
  return (
    <Field label={label} htmlFor={id} error={error} help={help}>
      <input id={id} type={type} maxLength={max} className="admin-input" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function SettingsForms(props: {
  business: BusinessSettings; branding: BrandingSettings; preferences: PreferenceSettings; analytics: AnalyticsSettings; inquiry: InquirySettings;
  media: Record<string, Img>; emailConfigured: boolean; canWrite: boolean;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Business");
  return (
    <div>
      <div role="tablist" aria-label="Settings sections" className="mb-4 flex flex-wrap gap-1 border-b border-admin-border">
        {TABS.map((t) => (
          <button key={t} role="tab" type="button" aria-selected={tab === t} className={cn("-mb-px border-b-2 px-3 py-2 text-sm", tab === t ? "border-admin-text font-semibold" : "border-transparent text-admin-muted hover:text-admin-text")} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <fieldset disabled={!props.canWrite} role="tabpanel" aria-label={tab}>
        {tab === "Business" && <BusinessForm initial={props.business} />}
        {tab === "Branding" && <BrandingForm initial={props.branding} media={props.media} />}
        {tab === "Inquiries" && <InquiryForm initial={props.inquiry} emailConfigured={props.emailConfigured} />}
        {tab === "Preferences" && <PreferencesForm initial={props.preferences} media={props.media} />}
        {tab === "Analytics" && <AnalyticsForm initial={props.analytics} />}
      </fieldset>
    </div>
  );
}

function BusinessForm({ initial }: { initial: BusinessSettings }) {
  const [v, setV] = useState(initial);
  const { errors, pending, save } = useSave("business");
  const f = (k: keyof BusinessSettings) => ({ value: v[k], onChange: (x: string) => setV({ ...v, [k]: x }), error: errors[k] });
  return (
    <Card title="Business information" description="Shown in the footer, contact page and structured data. Enter only accurate, verifiable details.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Text id="b-name" label="Business name" max={80} {...f("name")} />
        <Text id="b-tagline" label="Tagline" max={120} {...f("tagline")} />
        <Field label="Short description" htmlFor="b-desc" className="sm:col-span-2" error={errors.description}>
          <textarea id="b-desc" rows={3} maxLength={500} className="admin-textarea" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <Text id="b-email" label="Public email" type="email" {...f("email")} />
        <Text id="b-phone" label="Phone (optional)" help="International format, e.g. +92 …" {...f("phone")} />
        <Text id="b-wa" label="WhatsApp number (optional)" help="Used for WhatsApp buttons when enabled in Preferences" {...f("whatsapp")} />
        <Text id="b-loc" label="Location" {...f("location")} />
        <Text id="b-hours" label="Business hours (optional)" help="Leave empty unless confirmed" {...f("hours")} />
      </div>
      <button type="button" className="admin-btn-primary mt-4" disabled={pending} onClick={() => save(v)}>
        Save business information
      </button>
    </Card>
  );
}

const COLOR_LABELS: Record<keyof BrandColors, string> = { parchment: "Parchment (background)", sandstone: "Sandstone (panels)", bronze: "Bronze (accent)", iron: "Iron (secondary text)", charcoal: "Charcoal (main text)", white: "Soft white (cards)" };

function BrandingForm({ initial, media }: { initial: BrandingSettings; media: Record<string, Img> }) {
  const [v, setV] = useState(initial);
  const [imgs, setImgs] = useState(media);
  const { errors, pending, save } = useSave("branding");
  const img = (key: "logo_media_id" | "alt_logo_media_id" | "favicon_media_id") => ({
    value: v[key] ? (imgs[v[key]!] ?? null) : null,
    onChange: (a: Img | null) => {
      if (a) setImgs({ ...imgs, [a.id]: { id: a.id, path: a.path, alt_text: a.alt_text } });
      setV({ ...v, [key]: a?.id ?? null });
    },
    folder: "branding",
  });
  return (
    <Card title="Branding" description="Colour changes are checked for readable contrast before saving.">
      <div className="mb-6">
        <p className="admin-label">Colour theme</p>
        <p className="mb-3 text-xs text-admin-muted">Pick a ready-made theme, then adjust any colour below. Shades for text, borders and buttons are worked out automatically so the site stays readable. Save branding to apply it.</p>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {THEME_PRESETS.map((t) => {
            const active = matchingPreset(v.colors)?.id === t.id && v.heading_font === t.heading_font;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setV({ ...v, colors: { ...t.colors }, heading_font: t.heading_font })}
                  className={cn("flex w-full items-center gap-3 rounded-md border p-3 text-left transition-colors hover:border-admin-accent", active ? "border-admin-accent bg-admin-hover" : "border-admin-border")}
                >
                  <span className="flex shrink-0 overflow-hidden rounded border border-admin-border" aria-hidden>
                    {(["parchment", "sandstone", "bronze", "iron", "charcoal"] as const).map((k) => (
                      <span key={k} className="h-9 w-5" style={{ background: t.colors[k] }} />
                    ))}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{t.name}</span>
                    <span className="block text-xs text-admin-muted">{t.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <ImageField label="Logo (optional — the text wordmark is used when empty)" aspect="aspect-[3/1]" {...img("logo_media_id")} />
          <ImageField label="Light logo for the dark footer (optional — the text wordmark is used when empty)" aspect="aspect-[3/1]" {...img("alt_logo_media_id")} />
          <ImageField label="Favicon source (square)" aspect="aspect-square" {...img("favicon_media_id")} />
          <Field label="Heading font" htmlFor="br-font">
            <select id="br-font" className="admin-input" value={v.heading_font} onChange={(e) => setV({ ...v, heading_font: e.target.value as BrandingSettings["heading_font"] })}>
              <option value="cormorant">Cormorant Garamond (default)</option>
              <option value="cinzel">Cinzel</option>
            </select>
          </Field>
        </div>
        <div>
          <p className="admin-label">Colours</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(COLOR_LABELS) as (keyof BrandColors)[]).map((k) => (
              <div key={k}>
                <label htmlFor={`col-${k}`} className="text-xs text-admin-muted">
                  {COLOR_LABELS[k]}
                </label>
                <div className="mt-1 flex gap-2">
                  <input type="color" aria-label={`${COLOR_LABELS[k]} picker`} className="h-9 w-10 rounded border border-admin-border" value={v.colors[k]} onChange={(e) => setV({ ...v, colors: { ...v.colors, [k]: e.target.value.toUpperCase() } })} />
                  <input id={`col-${k}`} className="admin-input font-mono" value={v.colors[k]} onChange={(e) => setV({ ...v, colors: { ...v.colors, [k]: e.target.value } })} />
                </div>
                {errors[`colors.${k}`] && <p className="mt-1 text-xs text-red-600">{errors[`colors.${k}`]}</p>}
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-md p-4" style={{ background: v.colors.parchment, color: v.colors.charcoal }}>
            <p style={{ fontFamily: "serif", fontSize: 20 }}>Preview heading</p>
            <p style={{ color: v.colors.iron }} className="text-sm">
              Secondary text on the page background.
            </p>
            <span className="mt-2 inline-block rounded px-3 py-1.5 text-sm" style={{ background: v.colors.charcoal, color: v.colors.parchment }}>
              Button
            </span>
          </div>
        </div>
      </div>
      <button type="button" className="admin-btn-primary mt-4" disabled={pending} onClick={() => save(v)}>
        Save branding
      </button>
    </Card>
  );
}

function InquiryForm({ initial, emailConfigured }: { initial: InquirySettings; emailConfigured: boolean }) {
  const [v, setV] = useState(initial);
  const { errors, pending, save } = useSave("inquiry");
  return (
    <Card title="Inquiry handling">
      {!emailConfigured && (
        <div className="mb-4">
          <Notice tone="warning">No email provider is configured on the server (EMAIL_PROVIDER / RESEND_API_KEY / EMAIL_FROM). Inquiries are saved in the portal, but no emails are sent until it is configured.</Notice>
        </div>
      )}
      <div className="space-y-4">
        <Text id="iq-to" label="Send new-inquiry notifications to" type="email" value={v.recipient_email} onChange={(x) => setV({ ...v, recipient_email: x })} error={errors.recipient_email} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.notify_on_new} onChange={(e) => setV({ ...v, notify_on_new: e.target.checked })} /> Email a notification for every new inquiry
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.send_acknowledgment} onChange={(e) => setV({ ...v, send_acknowledgment: e.target.checked })} /> Send the customer an automatic acknowledgment
        </label>
        <Text id="iq-subj" label="Acknowledgment subject" max={120} value={v.acknowledgment_subject} onChange={(x) => setV({ ...v, acknowledgment_subject: x })} error={errors.acknowledgment_subject} />
        <Field label="Acknowledgment message" htmlFor="iq-body" help="The customer's name and inquiry reference are added automatically.">
          <textarea id="iq-body" rows={5} maxLength={2000} className="admin-textarea" value={v.acknowledgment_body} onChange={(e) => setV({ ...v, acknowledgment_body: e.target.value })} />
        </Field>
      </div>
      <button type="button" className="admin-btn-primary mt-4" disabled={pending} onClick={() => save(v)}>
        Save inquiry settings
      </button>
    </Card>
  );
}

function PreferencesForm({ initial, media }: { initial: PreferenceSettings; media: Record<string, Img> }) {
  const [v, setV] = useState(initial);
  const [share, setShare] = useState<Img | null>(initial.default_share_image_id ? (media[initial.default_share_image_id] ?? null) : null);
  const { errors, pending, save } = useSave("preferences");
  return (
    <Card title="General preferences">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Products per page" htmlFor="pf-pp" error={errors.products_per_page}>
          <input id="pf-pp" type="number" min={6} max={60} className="admin-input" value={v.products_per_page} onChange={(e) => setV({ ...v, products_per_page: Number(e.target.value) })} />
        </Field>
        <Field label="Default product order" htmlFor="pf-sort">
          <select id="pf-sort" className="admin-input" value={v.default_sort} onChange={(e) => setV({ ...v, default_sort: e.target.value as PreferenceSettings["default_sort"] })}>
            {PRODUCT_SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Text id="pf-tz" label="Time zone" value={v.timezone} onChange={(x) => setV({ ...v, timezone: x })} error={errors.timezone} />
        <Text id="pf-copy" label="Copyright text" value={v.copyright_text} onChange={(x) => setV({ ...v, copyright_text: x })} error={errors.copyright_text} />
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={v.whatsapp_inquiries} onChange={(e) => setV({ ...v, whatsapp_inquiries: e.target.checked })} /> Show WhatsApp inquiry buttons (requires a WhatsApp number in Business)
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={Boolean(v.whatsapp_float)} onChange={(e) => setV({ ...v, whatsapp_float: e.target.checked })} /> Show a floating “Chat with us” WhatsApp button on every page (requires a WhatsApp number in Business)
        </label>
        <div className="sm:col-span-2">
          <ImageField
            label="Default social sharing image"
            folder="branding"
            value={share}
            onChange={(a) => {
              const img = a ? { id: a.id, path: a.path, alt_text: a.alt_text } : null;
              setShare(img);
              setV({ ...v, default_share_image_id: img?.id ?? null });
            }}
          />
        </div>
        <div className="space-y-3 rounded-md border border-admin-border p-3 sm:col-span-2">
          <p className="text-sm font-medium">Announcement bar</p>
          <p className="text-xs text-admin-muted">A short message across the top of every page, e.g. “Now taking wholesale orders for 2027”. Leave the message empty to hide it. Visitors can close it; it shows again when you change the message.</p>
          <Field label="Message" htmlFor="pf-an" error={errors.announcement_text}>
            <input id="pf-an" maxLength={160} className="admin-input" value={v.announcement_text ?? ""} onChange={(e) => setV({ ...v, announcement_text: e.target.value })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Link text (optional)" htmlFor="pf-anl" error={errors.announcement_link_label}>
              <input id="pf-anl" maxLength={40} className="admin-input" value={v.announcement_link_label ?? ""} onChange={(e) => setV({ ...v, announcement_link_label: e.target.value })} placeholder="e.g. Ask us" />
            </Field>
            <Field label="Link address (optional)" htmlFor="pf-anh" error={errors.announcement_link_href}>
              <input id="pf-anh" maxLength={500} className="admin-input" value={v.announcement_link_href ?? ""} onChange={(e) => setV({ ...v, announcement_link_href: e.target.value })} placeholder="/contact" />
            </Field>
          </div>
        </div>
        <div className="space-y-2 rounded-md border border-admin-border p-3 sm:col-span-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={v.maintenance_mode} onChange={(e) => setV({ ...v, maintenance_mode: e.target.checked })} /> Maintenance mode (hides the public website)
          </label>
          <Field label="Maintenance message" htmlFor="pf-mm">
            <textarea id="pf-mm" rows={2} maxLength={300} className="admin-textarea" value={v.maintenance_message} onChange={(e) => setV({ ...v, maintenance_message: e.target.value })} />
          </Field>
        </div>
      </div>
      <button type="button" className="admin-btn-primary mt-4" disabled={pending} onClick={() => save({ ...v, language: "en" })}>
        Save preferences
      </button>
    </Card>
  );
}

function AnalyticsForm({ initial }: { initial: AnalyticsSettings }) {
  const [v, setV] = useState(initial);
  const { errors, pending, save } = useSave("analytics");
  return (
    <Card title="Analytics">
      <div className="space-y-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.first_party_enabled} onChange={(e) => setV({ ...v, first_party_enabled: e.target.checked })} /> Record privacy-friendly first-party statistics (no cookies)
        </label>
        <Text id="an-ga" label="Google Analytics 4 measurement ID (optional)" value={v.ga_measurement_id} onChange={(x) => setV({ ...v, ga_measurement_id: x.trim().toUpperCase() })} error={errors.ga_measurement_id} help="When set, Google Analytics loads only after a visitor accepts analytics cookies. Update the privacy policy before enabling it." />
      </div>
      <button type="button" className="admin-btn-primary mt-4" disabled={pending} onClick={() => save(v)}>
        Save analytics settings
      </button>
    </Card>
  );
}
