"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { buildGptInstructions, MAX_PHOTO_DESIGNS, PHOTO_STYLES, photoDesigns, type ChatgptHelperSettings, type InstructionContext } from "@/lib/chatgpt-helper";
import Link from "next/link";
import { THEME_PRESETS } from "@/lib/theme";

const THEME_COUNT = THEME_PRESETS.length;
import { saveSettings } from "@/lib/admin/actions/settings";
import type { AnalyticsSettings, BrandColors, BrandingSettings, BusinessSettings, InquirySettings, PreferenceSettings } from "@/lib/types";
import { PRODUCT_SORTS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Card, Field, Notice } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/media";
import { toast } from "@/components/admin/toast";

type Img = { id: string; path: string; alt_text: string };
const TABS = ["Business", "Branding", "Inquiries", "Preferences", "Analytics", "ChatGPT helper"] as const;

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
  media: Record<string, Img>; emailConfigured: boolean; canWrite: boolean; chatgpt: ChatgptHelperSettings; chatgptContext: InstructionContext;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Business");
  // /admin/settings#chatgpt opens the ChatGPT helper tab (linked from the product editor).
  useEffect(() => {
    if (window.location.hash === "#chatgpt") setTab("ChatGPT helper");
  }, []);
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
        {tab === "ChatGPT helper" && <ChatgptHelperForm initial={props.chatgpt} context={props.chatgptContext} />}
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
      <p className="mb-5 rounded-lg border border-admin-border bg-admin-hover/50 px-4 py-3 text-sm">
        Want a ready-made look? Browse {THEME_COUNT} colour themes in{" "}
        <Link href="/admin/theme" className="font-medium underline underline-offset-2">
          Color Theme
        </Link>
        . Use the colours below to fine-tune.
      </p>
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

function ChatgptHelperForm({ initial, context }: { initial: ChatgptHelperSettings; context: InstructionContext }) {
  // Older settings stored one preset's text as the style: that preset is now a ticked design instead.
  const [v, setV] = useState<ChatgptHelperSettings>(() => {
    const preset = PHOTO_STYLES.find((p) => p.prompt === initial.photo_style.trim());
    if (!preset) return initial;
    const ids = initial.photo_designs.includes(preset.id) ? initial.photo_designs : [...initial.photo_designs, preset.id].slice(0, MAX_PHOTO_DESIGNS);
    return { ...initial, photo_designs: ids, photo_style: "" };
  });
  const [copied, setCopied] = useState(false);
  const { errors, pending, save } = useSave("chatgpt_helper");
  const instructions = buildGptInstructions(v, context);
  const designs = photoDesigns(v);
  const used = v.photo_designs.length + (v.photo_style.trim() ? 1 : 0);
  const toggleDesign = (id: string, on: boolean) =>
    setV({ ...v, photo_designs: on ? PHOTO_STYLES.map((p) => p.id).filter((x) => x === id || v.photo_designs.includes(x)) : v.photo_designs.filter((x) => x !== id) });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(instructions);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the text and press Ctrl+C.");
    }
  };

  return (
    <div className="space-y-6">
      <Card title="ChatGPT helper" description="Use your own ChatGPT Plus account to make product photos and write product details. Nothing is sent to ChatGPT by the website, and it costs nothing extra.">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
          <li>Tick the photo designs you want and set the writing tone below, then click <strong>Save</strong>.</li>
          <li>
            In <a href="https://chatgpt.com/" target="_blank" rel="noreferrer" className="underline">ChatGPT</a>, click <strong>+</strong> next to <strong>Projects</strong> in the sidebar. Name it, for example “{context.brandName} Product Studio”, choose <strong>Project-only memory</strong> and create it.
          </li>
          <li>Open the project’s <strong>⋯ → Project settings</strong>, click <strong>Copy instructions</strong> below, paste them into <strong>Instructions</strong> and save.</li>
          <li>Copy the project’s address from the browser’s address bar (it ends in <code>/project</code>), paste it below and save again.</li>
        </ol>
        <p className="admin-help mt-3">A Custom GPT link (chatgpt.com/g/g-…) also works. Then, in any product: upload a photo and click <strong>Send to ChatGPT</strong>. If you add categories or specification fields later, paste the instructions into the project again.</p>
      </Card>

      <Card title="Style">
        <div className="grid gap-4">
          <Field label="Your ChatGPT project link" htmlFor="cg-url" error={errors.gpt_url} help="Leave empty to use a normal ChatGPT chat (you will then paste the instructions yourself each time).">
            <input id="cg-url" className="admin-input" placeholder="https://chatgpt.com/g/g-p-…/project" value={v.gpt_url} onChange={(e) => setV({ ...v, gpt_url: e.target.value })} />
          </Field>
          <fieldset>
            <legend className="admin-label">Photo designs</legend>
            <p className="admin-help mb-2">
              ChatGPT makes one photo for each design you tick, so you can pick the one you like. Choose up to {MAX_PHOTO_DESIGNS} (more designs take longer). {used} of {MAX_PHOTO_DESIGNS} chosen.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {PHOTO_STYLES.map((p) => {
                const on = v.photo_designs.includes(p.id);
                return (
                  <label key={p.id} className={cn("flex cursor-pointer gap-2 rounded-md border p-2.5 text-sm", on ? "border-admin-brand bg-admin-brand/[0.06]" : "border-admin-border", !on && used >= MAX_PHOTO_DESIGNS && "cursor-not-allowed opacity-50")}>
                    <input type="checkbox" className="mt-0.5" checked={on} disabled={!on && used >= MAX_PHOTO_DESIGNS} onChange={(e) => toggleDesign(p.id, e.target.checked)} />
                    <span>
                      <span className="font-medium">{p.label}</span>
                      <span className="block text-xs text-admin-muted">{p.prompt}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.photo_designs && <p className="mt-1 text-xs text-red-600">{errors.photo_designs}</p>}
          </fieldset>
          <Field
            label="Your own design (optional)"
            htmlFor="cg-style"
            error={errors.photo_style}
            help="Describe a background and light in your own words, e.g. “on a moss-covered rock in a misty forest”. It counts as one of the designs."
          >
            <textarea
              id="cg-style"
              rows={2}
              maxLength={600}
              className="admin-textarea"
              value={v.photo_style}
              disabled={!v.photo_style.trim() && used >= MAX_PHOTO_DESIGNS}
              onChange={(e) => setV({ ...v, photo_style: e.target.value })}
            />
          </Field>
          <p className="text-sm">
            ChatGPT will make: {designs.map((d, i) => `${i + 1}. ${d.label}`).join(" · ")}
          </p>
          <Field label="Writing tone" htmlFor="cg-tone" error={errors.writing_tone}>
            <textarea id="cg-tone" rows={2} maxLength={400} className="admin-textarea" value={v.writing_tone} onChange={(e) => setV({ ...v, writing_tone: e.target.value })} />
          </Field>
          <Field label="Anything else ChatGPT should know (optional)" htmlFor="cg-extra" error={errors.extra_notes} help="e.g. “All our blades are Damascus steel unless the photo clearly shows otherwise.”">
            <textarea id="cg-extra" rows={2} maxLength={1000} className="admin-textarea" value={v.extra_notes} onChange={(e) => setV({ ...v, extra_notes: e.target.value })} />
          </Field>
        </div>
        <button type="button" className="admin-btn-primary mt-4" disabled={pending} onClick={() => save(v)}>
          Save ChatGPT helper
        </button>
      </Card>

      <Card
        title="Instructions for your ChatGPT project"
        description={`${instructions.length.toLocaleString()} of 8,000 characters. Includes your designs, categories and specification fields. After saving a change, paste them into your ChatGPT project again.`}
        actions={
          <button type="button" className="admin-btn-secondary h-8" onClick={() => void copy()}>
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : "Copy instructions"}
          </button>
        }
      >
        {instructions.length > 8000 && <div className="mb-3"><Notice tone="warning">These instructions are longer than ChatGPT allows. Shorten the style, tone or extra notes.</Notice></div>}
        <textarea readOnly rows={14} aria-label="ChatGPT project instructions" className="admin-textarea font-mono text-xs" value={instructions} onFocus={(e) => e.target.select()} />
      </Card>
    </div>
  );
}
