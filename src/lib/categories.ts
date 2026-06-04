export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface CategoriesPageResult {
  categories: Category[];
  pageInfo: {
    hasNextPage: boolean;
    endCursor: string | null;
  };
}

export function mergeCategoryPages(
  pages: CategoriesPageResult[] | undefined
): Category[] {
  if (!pages?.length) return [];

  const byId = new Map<string, Category>();
  for (const page of pages) {
    for (const category of page.categories) {
      if (category?.id && !byId.has(category.id)) {
        byId.set(category.id, category);
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  );
}
