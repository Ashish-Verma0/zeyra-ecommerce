import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  description?: string;
  children?: {
    edges?: Array<{ node: CategoryNode }>;
  };
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export const useCategories = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["categories"],
    queryFn: async (): Promise<Category[]> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.CATEGORIES,
        variables: {
          first: 50,
          childrenFirst: 100,
        },
      });

      if (response.data?.errors) {
        throw new Error(response.data.errors[0]?.message || "Failed to fetch categories");
      }

      const edges = response.data?.data?.categories?.edges;

      if (!edges || !Array.isArray(edges)) {
        return [];
      }

      /**
       * Flatten root + children once each:
       * - same `id` / `slug` (repeated in tree)
       * - same display `name` with different slug (e.g. two "Audiobooks" rows in Saleor)
       */
      const byId = new Map<string, Category>();
      const seenSlugs = new Set<string>();
      const seenNames = new Set<string>();

      const add = (c: Category) => {
        if (!c?.id || !c.slug || byId.has(c.id)) return;
        if (seenSlugs.has(c.slug)) return;
        const nameKey = c.name.trim().toLowerCase();
        if (nameKey && seenNames.has(nameKey)) return;
        seenSlugs.add(c.slug);
        if (nameKey) seenNames.add(nameKey);
        byId.set(c.id, c);
      };

      for (const edge of edges) {
        const node = edge.node as CategoryNode;
        add({
          id: node.id,
          name: node.name,
          slug: node.slug,
          description: node.description,
        });
        const childEdges = node.children?.edges;
        if (childEdges && Array.isArray(childEdges)) {
          for (const child of childEdges) {
            const n = child.node;
            add({
              id: n.id,
              name: n.name,
              slug: n.slug,
              description: n.description,
            });
          }
        }
      }

      return Array.from(byId.values()).sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
      );
    },
    enabled: true,
    staleTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return {
    categories: data || [],
    isLoading,
    error,
  };
};

