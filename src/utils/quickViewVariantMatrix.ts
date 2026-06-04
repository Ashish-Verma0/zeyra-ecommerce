import type { ProductDetail } from "@/hooks/useProductDetail";

type Variant = ProductDetail["variants"][number];
type AttrRow = Variant["attributes"][number];
type AttrVal = AttrRow["values"][number];

const HEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function isColorLike(slug: string, name: string, inputType?: string | null): boolean {
  const s = `${slug} ${name}`.toLowerCase();
  if (s.includes("color") || s.includes("colour")) return true;
  return (inputType ?? "").toUpperCase() === "SWATCH";
}

function swatchHex(val: AttrVal): string | undefined {
  const raw = (val.value ?? "").trim();
  if (HEX.test(raw)) return raw;
  if (HEX.test(val.name.trim())) return val.name.trim();
  return undefined;
}

function variantHasValueId(v: Variant, attrSlug: string, valueId: string): boolean {
  const row = v.attributes?.find((a) => a.attribute.slug === attrSlug);
  return row?.values?.some((x) => x.id === valueId) ?? false;
}

export function collectValuesForSlug(variants: Variant[], slug: string): Array<{ id: string; name: string; swatchHex?: string }> {
  const map = new Map<string, { id: string; name: string; swatchHex?: string }>();
  for (const v of variants) {
    const row = v.attributes?.find((a) => a.attribute.slug === slug);
    for (const val of row?.values ?? []) {
      if (!map.has(val.id)) {
        map.set(val.id, {
          id: val.id,
          name: val.name,
          swatchHex: swatchHex(val),
        });
      }
    }
  }
  return [...map.values()];
}

export function secondaryOptionsForColor(
  variants: Variant[],
  colorSlug: string,
  colorValueId: string,
  secondarySlug: string
): Array<{ id: string; name: string }> {
  const map = new Map<string, { id: string; name: string }>();
  for (const v of variants) {
    if (!variantHasValueId(v, colorSlug, colorValueId)) continue;
    const row = v.attributes?.find((a) => a.attribute.slug === secondarySlug);
    for (const val of row?.values ?? []) {
      if (!map.has(val.id)) map.set(val.id, { id: val.id, name: val.name });
    }
  }
  return [...map.values()];
}

export function findVariant(
  variants: Variant[],
  colorSlug: string | null,
  colorValueId: string | null,
  secondarySlug: string | null,
  secondaryValueId: string | null
): Variant | null {
  return (
    variants.find((v) => {
      if (colorSlug && colorValueId && !variantHasValueId(v, colorSlug, colorValueId)) return false;
      if (secondarySlug && secondaryValueId && !variantHasValueId(v, secondarySlug, secondaryValueId)) {
        return false;
      }
      return true;
    }) ?? null
  );
}

export type QuickViewMatrix =
  | {
      kind: "two_dim";
      variants: Variant[];
      colorSlug: string;
      colorLabel: string;
      secondarySlug: string;
      secondaryLabel: string;
      colorOptions: Array<{ id: string; name: string; swatchHex?: string }>;
    }
  | {
      kind: "one_dim";
      variants: Variant[];
      dimSlug: string;
      dimLabel: string;
      options: Array<{ id: string; name: string; swatchHex?: string }>;
    }
  | {
      kind: "variants_only";
      variants: Variant[];
      chips: Array<{ id: string; name: string }>;
    }
  | { kind: "empty" };

export function buildQuickViewMatrix(product: ProductDetail | null | undefined): QuickViewMatrix {
  if (!product?.variants?.length) return { kind: "empty" };

  const variants = product.variants;

  const attrs0 = variants[0].attributes ?? [];
  if (attrs0.length === 0) {
    return {
      kind: "variants_only",
      variants,
      chips: variants.map((v) => ({
        id: v.id,
        name: v.name?.trim() || v.sku || "Variant",
      })),
    };
  }

  if (attrs0.length === 1) {
    const a = attrs0[0].attribute;
    const slug = a.slug;
    const label = a.name;
    const options = collectValuesForSlug(variants, slug);
    return { kind: "one_dim", variants, dimSlug: slug, dimLabel: label, options };
  }

  const dimA = attrs0[0].attribute;
  const dimB = attrs0[1].attribute;

  let colorSlug: string;
  let colorLabel: string;
  let secondarySlug: string;
  let secondaryLabel: string;

  const aColor = isColorLike(dimA.slug, dimA.name, dimA.inputType);
  const bColor = isColorLike(dimB.slug, dimB.name, dimB.inputType);

  if (aColor && !bColor) {
    colorSlug = dimA.slug;
    colorLabel = dimA.name;
    secondarySlug = dimB.slug;
    secondaryLabel = dimB.name;
  } else if (bColor && !aColor) {
    colorSlug = dimB.slug;
    colorLabel = dimB.name;
    secondarySlug = dimA.slug;
    secondaryLabel = dimA.name;
  } else {
    colorSlug = dimA.slug;
    colorLabel = dimA.name;
    secondarySlug = dimB.slug;
    secondaryLabel = dimB.name;
  }

  const colorOptions = collectValuesForSlug(variants, colorSlug);

  return {
    kind: "two_dim",
    variants,
    colorSlug,
    colorLabel,
    secondarySlug,
    secondaryLabel,
    colorOptions,
  };
}
