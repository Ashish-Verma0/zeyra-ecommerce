/** Saleor GraphQL global IDs are base64 (e.g. UHJvZHVjdDoxMjM=). */
export function isSaleorGlobalId(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  if (v.startsWith("UHJv")) return true;
  return v.includes("=") && /^[A-Za-z0-9+/=]+$/.test(v);
}
