/** The site-wide announcement bar (safe on the server and in the browser). */
export const ANNOUNCEMENT_KEY = "craftvik.announcement.v1";

/** Short fingerprint of the message, so a closed bar comes back when the text changes. */
export function announcementId(text: string, href = ""): string {
  let h = 5381;
  for (const ch of `${text}|${href}`) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

/**
 * Runs before the page paints: hides a bar the visitor already closed, so it never flashes
 * on screen or shifts the page.
 */
export function announcementBootScript(id: string): string {
  return `try{if(localStorage.getItem(${JSON.stringify(ANNOUNCEMENT_KEY)})===${JSON.stringify(id)})document.documentElement.setAttribute("data-announcement-closed","")}catch(e){}`;
}
