import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

/**
 * Rich text is stored as Markdown and rendered to HTML on the server.
 * Raw HTML in the source is escaped, and the output is sanitised with a strict
 * allow-list, so administrator content can never inject scripts (XSS).
 */
const renderer = new marked.Renderer();
renderer.html = ({ text }) => escapeHtml(text);

marked.use({ renderer, gfm: true, breaks: false });

const ALLOWED: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "em", "b", "i", "ul", "ol", "li", "a", "h2", "h3", "h4", "blockquote", "hr", "code", "pre", "table", "thead", "tbody", "tr", "th", "td"],
  allowedAttributes: { a: ["href", "title", "rel", "target"] },
  allowedSchemes: ["https", "mailto", "tel"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  transformTags: {
    // Promote stray h1s so each page keeps a single <h1>.
    h1: "h2",
    a: (tagName, source) => {
      const href = source.href ?? "";
      const external = /^https:\/\//i.test(href);
      const attribs: Record<string, string> = external ? { href, rel: "noopener noreferrer", target: "_blank" } : { href };
      return { tagName, attribs };
    },
  },
};

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function renderMarkdown(source: string | null | undefined): string {
  if (!source?.trim()) return "";
  const html = marked.parse(source, { async: false }) as string;
  return sanitizeHtml(html, ALLOWED);
}

export function sanitizePlainText(input: string, maxLength = 5000): string {
  return sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} }).slice(0, maxLength).trim();
}
