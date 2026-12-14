"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * First-party, cookieless page-view beacon. Sends only the path and referring host;
 * the server derives country/device and stores a daily-rotating anonymous hash.
 */
export function PageViewBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (navigator.webdriver) return; // ignore automated browsers
    const body = JSON.stringify({ path: pathname, referrer: document.referrer || null });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/collect", blob)) {
      fetch("/api/collect", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
    }
  }, [pathname]);
  return null;
}

const CONSENT_KEY = "fl-analytics-consent";
const CONSENT_RESET_EVENT = "fl-consent-reset";

/**
 * Footer control that lets visitors change or withdraw their analytics choice at any time
 * (GDPR Art. 7(3): withdrawing consent must be as easy as giving it). Re-opens the banner.
 */
export function CookiePreferencesButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        localStorage.removeItem(CONSENT_KEY);
        window.dispatchEvent(new Event(CONSENT_RESET_EVENT));
      }}
    >
      Cookie preferences
    </button>
  );
}

/** Optional Google Analytics, loaded only after the visitor explicitly agrees. */
export function GoogleAnalyticsWithConsent({ measurementId }: { measurementId: string }) {
  const [consent, setConsent] = useState<"granted" | "denied" | null | "unknown">("unknown");

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_KEY);
    setConsent(stored === "granted" || stored === "denied" ? stored : null);
    const reset = () => setConsent(null);
    window.addEventListener(CONSENT_RESET_EVENT, reset);
    return () => window.removeEventListener(CONSENT_RESET_EVENT, reset);
  }, []);

  const choose = (value: "granted" | "denied") => {
    localStorage.setItem(CONSENT_KEY, value);
    // Google's documented opt-out flag: stops an already-loaded gtag from sending further hits.
    (window as unknown as Record<string, boolean>)[`ga-disable-${measurementId}`] = value === "denied";
    setConsent(value);
  };

  if (consent === "granted") {
    return (
      <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(measurementId)},{anonymize_ip:true});`}
        </Script>
      </>
    );
  }
  if (consent !== null) return null;

  return (
    <div role="region" aria-label="Analytics preferences" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl print:hidden border border-line bg-soft-white p-4 text-sm text-iron shadow-[var(--shadow-lift)] sm:flex sm:items-center sm:gap-4">
      <p className="flex-1">
        May we use Google Analytics cookies to understand how our website is used? See our{" "}
        <Link href="/privacy-policy" className="link-underline">
          privacy policy
        </Link>
        .
      </p>
      <div className="mt-3 flex gap-2 sm:mt-0">
        <button type="button" onClick={() => choose("denied")} className="btn-outline min-h-9 px-4">
          Decline
        </button>
        <button type="button" onClick={() => choose("granted")} className="btn-primary min-h-9 px-4">
          Accept
        </button>
      </div>
    </div>
  );
}
