const RICH_TEXT_TAG = /<(?:p|div|br|span|b|strong|i|em|u|s|strike|ul|ol|li|h[1-3]|blockquote|font)\b/i;

const ALLOWED_TAGS = new Set([
  "P",
  "DIV",
  "BR",
  "SPAN",
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "S",
  "STRIKE",
  "UL",
  "OL",
  "LI",
  "H1",
  "H2",
  "H3",
  "BLOCKQUOTE",
  "FONT",
]);

const DROP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "LINK",
  "META",
  "SVG",
  "MATH",
  "TEMPLATE",
  "NOSCRIPT",
]);

const SAFE_STYLE_PROPS = [
  "color",
  "background-color",
  "font-size",
  "font-weight",
  "font-style",
  "text-decoration",
  "text-align",
];

const FONT_SIZE_TAGS: Record<string, string> = {
  "1": "10px",
  "2": "13px",
  "3": "16px",
  "4": "18px",
  "5": "24px",
  "6": "32px",
  "7": "48px",
};

const SAFE_ALIGN = new Set(["left", "right", "center", "justify"]);
const SAFE_WEIGHT = /^(normal|bold|bolder|lighter|[1-9]00)$/i;
const SAFE_FONT_STYLE = /^(normal|italic|oblique)$/i;
const SAFE_TEXT_DECORATION = /^(none|underline|line-through|underline line-through|line-through underline)$/i;

function cssSupports(property: string, value: string): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function"
    ? CSS.supports(property, value)
    : true;
}

function safeStyleValue(property: string, value: string): boolean {
  if (/url\s*\(|expression\s*\(|javascript:/i.test(value)) return false;
  switch (property) {
    case "text-align":
      return SAFE_ALIGN.has(value);
    case "font-weight":
      return SAFE_WEIGHT.test(value);
    case "font-style":
      return SAFE_FONT_STYLE.test(value);
    case "text-decoration":
      return SAFE_TEXT_DECORATION.test(value);
    case "font-size":
      return cssSupports("font-size", value);
    default:
      return cssSupports("color", value);
  }
}

function copySafeStyle(source: HTMLElement, target: HTMLElement) {
  for (const property of SAFE_STYLE_PROPS) {
    const value = source.style.getPropertyValue(property).trim();
    if (!value || !safeStyleValue(property, value)) continue;
    target.style.setProperty(property, value);
  }
}

function sanitizeNode(node: Node, doc: Document): Node[] {
  if (node.nodeType === 3) {
    return [doc.createTextNode(node.textContent ?? "")];
  }
  if (node.nodeType !== 1) return [];

  const element = node as HTMLElement;
  const tag = element.tagName.toUpperCase();

  if (DROP_TAGS.has(tag)) return [];

  if (!ALLOWED_TAGS.has(tag)) {
    const unwrapped: Node[] = [];
    element.childNodes.forEach((child) => unwrapped.push(...sanitizeNode(child, doc)));
    return unwrapped;
  }

  if (tag === "BR") return [doc.createElement("br")];

  if (tag === "FONT") {
    const span = doc.createElement("span");
    const color = element.getAttribute("color");
    if (color && safeStyleValue("color", color)) span.style.color = color;
    const size = element.getAttribute("size");
    if (size && FONT_SIZE_TAGS[size]) span.style.fontSize = FONT_SIZE_TAGS[size];
    element.childNodes.forEach((child) => {
      sanitizeNode(child, doc).forEach((clean) => span.appendChild(clean));
    });
    return [span];
  }

  const clean = doc.createElement(tag.toLowerCase());
  copySafeStyle(element, clean);
  element.childNodes.forEach((child) => {
    sanitizeNode(child, doc).forEach((cleanChild) => clean.appendChild(cleanChild));
  });
  return [clean];
}

export function looksLikeRichText(value: string): boolean {
  return RICH_TEXT_TAG.test(value);
}

export function sanitizeRichText(value: string): string {
  if (!value) return "";
  if (typeof DOMParser === "undefined") {
    return value.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  const doc = new DOMParser().parseFromString(value, "text/html");
  const container = doc.createElement("div");
  doc.body.childNodes.forEach((child) => {
    sanitizeNode(child, doc).forEach((clean) => container.appendChild(clean));
  });
  return container.innerHTML;
}

export function richTextHasContent(value: string): boolean {
  if (!value) return false;
  const text = value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/[\u200b\ufeff]/g, "");
  return text.trim().length > 0;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function plainTextToHtml(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br>");
}

export function richTextToEditorHtml(value: string): string {
  if (!value) return "";
  if (looksLikeRichText(value)) return sanitizeRichText(value);
  return plainTextToHtml(value);
}

export function normalizeRichTextForSave(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!looksLikeRichText(trimmed)) return trimmed;
  const clean = sanitizeRichText(trimmed).replace(/\u200b/g, "");
  return richTextHasContent(clean) ? clean : null;
}
