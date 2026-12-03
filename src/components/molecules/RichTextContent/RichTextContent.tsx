import { useMemo } from "react";
import { looksLikeRichText, richTextHasContent, sanitizeRichText } from "../../../utils/richText";

export function RichTextContent({ html, className }: { html: string; className?: string }) {
  const isHtml = useMemo(() => looksLikeRichText(html), [html]);
  const clean = useMemo(() => (isHtml ? sanitizeRichText(html) : ""), [html, isHtml]);

  if (!richTextHasContent(html)) return null;

  if (!isHtml) {
    return <div className={`${className ?? ""} whitespace-pre-wrap`}>{html}</div>;
  }

  return <div className={`rich-text ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: clean }} />;
}
