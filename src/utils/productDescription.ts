type EditorBlock = {
  type?: string;
  data?: { text?: string; items?: string[]; level?: number };
};

function containsHtmlMarkup(text: string): boolean {
  return /<[a-z][\s\S]*>/i.test(text);
}

/** Strip tags for safe plain-text previews. */
export function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Basic sanitization before dangerouslySetInnerHTML. */
export function sanitizeProductHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function blocksToText(blocks: EditorBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === "paragraph" && block.data?.text) {
        return block.data.text;
      }
      if (block.type === "header" && block.data?.text) {
        return block.data.text;
      }
      if (block.type === "list" && block.data?.items) {
        return block.data.items.join("\n");
      }
      return "";
    })
    .filter((t) => t.trim().length > 0)
    .join("\n\n");
}

/** Parse Saleor description (EditorJS JSON, HTML, or plain text). */
export function parseEditorJsDescription(
  description: string | null,
): { text: string; isHtml: boolean } {
  if (!description) return { text: "", isHtml: false };

  const raw = description.trim();
  if (!raw) return { text: "", isHtml: false };

  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { blocks?: EditorBlock[] };
      if (parsed?.blocks && Array.isArray(parsed.blocks)) {
        const text = blocksToText(parsed.blocks);
        if (!text) return { text: "", isHtml: false };
        const isHtml = containsHtmlMarkup(text);
        return {
          text: isHtml ? sanitizeProductHtml(text) : text,
          isHtml,
        };
      }
    } catch {
      // fall through
    }
  }

  if (containsHtmlMarkup(raw)) {
    return { text: sanitizeProductHtml(raw), isHtml: true };
  }

  return { text: raw, isHtml: false };
}
