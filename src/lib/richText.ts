type EditorBlock = {
  type?: string;
  data?: {
    text?: string;
    items?: string[];
  };
};

/** Saleor Editor.js JSON, HTML, or plain text → readable plain string. */
export function plainTextFromRichContent(
  content: string | undefined | null,
  max = 240
): string {
  if (!content?.trim()) return "";

  const trimmed = content.trim();

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as { blocks?: EditorBlock[] };
      if (parsed?.blocks && Array.isArray(parsed.blocks)) {
        const text = parsed.blocks
          .map((block) => {
            if (block.type === "paragraph" && block.data?.text) {
              return block.data.text;
            }
            if (block.type === "header" && block.data?.text) {
              return block.data.text;
            }
            if (block.type === "list" && block.data?.items) {
              return block.data.items.join(" ");
            }
            return "";
          })
          .filter((part) => part.trim().length > 0)
          .join(" ")
          .replace(/&nbsp;/gi, " ")
          .replace(/\s+/g, " ")
          .trim();

        if (text) {
          return max > 0 && text.length > max ? `${text.slice(0, max)}…` : text;
        }
      }
    } catch {
      // fall through
    }
  }

  if (trimmed.includes("<")) {
    const text = trimmed
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    return max > 0 && text.length > max ? `${text.slice(0, max)}…` : text;
  }

  const text = trimmed.replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
  return max > 0 && text.length > max ? `${text.slice(0, max)}…` : text;
}
