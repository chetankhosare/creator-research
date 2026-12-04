import "server-only";

import sanitizeHtml from "sanitize-html";

/** Sanitises moderator-authored rich text before storage/rendering. */
export function sanitizeRichHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "ul", "ol",
      "li", "a", "blockquote", "table", "thead", "tbody", "tr", "th", "td",
      "hr", "span",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      span: ["style"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedStyles: {
      span: {
        "font-weight": [/^bold$/],
        "font-style": [/^italic$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
}

/** Rejects control characters and limits length for plain-text user input. */
export function cleanText(value: string, max = 10000) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}
