import { renderMarkdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";

/** Renders administrator Markdown as sanitised HTML. */
export function Prose({ markdown, className }: { markdown: string; className?: string }) {
  const html = renderMarkdown(markdown);
  if (!html) return null;
  return <div className={cn("prose-forged", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
