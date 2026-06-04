import type { ProductDetail } from "@/hooks/useProductDetail";
import { parseEditorJsDescription } from "@/utils/productDescription";

export type ProductSpecSection = {
  key: string;
  heading: string;
  contentType: "text" | "list";
  content?: string;
  isHtml?: boolean;
  items?: string[];
};

const SKIP_ATTR_SLUGS = new Set(["brand"]);

export function buildProductSpecSections(product: ProductDetail): ProductSpecSection[] {
  const sections: ProductSpecSection[] = [];

  const desc = parseEditorJsDescription(product.description);
  if (desc.text.trim()) {
    sections.push({
      key: "description",
      heading: "Description",
      contentType: "text",
      content: desc.text,
      isHtml: desc.isHtml,
    });
  }

  for (const attr of product.attributes ?? []) {
    const slug = attr.attribute.slug.toLowerCase();
    if (SKIP_ATTR_SLUGS.has(slug)) continue;

    const values = attr.values
      .map((v) => (v.name || v.value || "").trim())
      .filter(Boolean);
    if (!values.length) continue;

    if (values.length === 1) {
      const parsed = parseEditorJsDescription(values[0]);
      sections.push({
        key: slug,
        heading: attr.attribute.name,
        contentType: "text",
        content: parsed.text,
        isHtml: parsed.isHtml,
      });
    } else {
      sections.push({
        key: slug,
        heading: attr.attribute.name,
        contentType: "list",
        items: values,
      });
    }
  }

  if (!sections.length && product.productType?.name) {
    sections.push({
      key: "product-type",
      heading: "Product type",
      contentType: "text",
      content: product.productType.name,
    });
  }

  return sections;
}
