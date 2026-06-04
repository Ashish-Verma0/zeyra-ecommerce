import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductGrid from "@/components/products/ProductGrid";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  normalizeProductSortParam,
  PRODUCT_SORT_MODES,
  SORT_OPTION_LABELS,
  type ProductSortMode,
} from "@/utils/saleorProductSort";
import { useCategoryProducts } from "@/hooks/useCategoryProducts";
import { useHeaderCategories } from "@/hooks/useHeaderCategories";
import { Check, ChevronDown, LayoutGrid, List, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { plainTextFromRichContent } from "@/lib/richText";
import heroSmartLock from "@/assets/hero-smart-lock.jpg";
import ProductGridSkeleton from "@/components/products/ProductGridSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

const HEX_COLOR = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function expandHexForCompare(raw: string): string {
  let s = raw.trim();
  if (!HEX_COLOR.test(s)) return s;
  if (s.length === 4) {
    const r = s[1];
    const g = s[2];
    const b = s[3];
    s = `#${r}${r}${g}${g}${b}${b}`;
  }
  return s.toUpperCase();
}

function colorsMatch(a: string, b: string): boolean {
  const x = a.trim();
  const y = b.trim();
  if (HEX_COLOR.test(x) && HEX_COLOR.test(y)) {
    return expandHexForCompare(x) === expandHexForCompare(y);
  }
  return x.localeCompare(y, undefined, { sensitivity: "accent" }) === 0;
}

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const categorySlug = searchParams.get("category");

  // ======================
  // FILTER / PAGE STATES
  // ======================
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [showFilters, setShowFilters] = useState(false);
  const [drawerCategoriesOpen, setDrawerCategoriesOpen] = useState(true);
  const [drawerPriceOpen, setDrawerPriceOpen] = useState(true);
  const [drawerColorOpen, setDrawerColorOpen] = useState(true);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  const sortBy = normalizeProductSortParam(searchParams.get("sort"));
  const viewMode = searchParams.get("view") === "list" ? "list" : "grid";

  const setSortInUrl = (value: ProductSortMode) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === "recommended") {
          next.delete("sort");
        } else {
          next.set("sort", value);
        }
        return next;
      },
      { replace: true }
    );
  };

  const setViewInUrl = (mode: "grid" | "list") => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (mode === "grid") {
          next.delete("view");
        } else {
          next.set("view", "list");
        }
        return next;
      },
      { replace: true }
    );
  };

  const {
    categories,
    isLoading: categoriesLoading,
    isFetchingNextPage: categoriesLoadingMore,
    hasNextPage: hasMoreCategories,
    loadMoreCategories,
  } = useHeaderCategories();

  const {
    categoryData,
    isLoading: categoryLoading,
    isPending: categoryPending,
    isError: categoryError,
    error: categoryQueryError,
  } = useCategoryProducts(categorySlug, {
    page: currentPage,
    pageSize: itemsPerPage,
    sort: sortBy,
  });

  const [isCategoryTransitioning, setIsCategoryTransitioning] =
    useState(false);

  const colorFilterSignature = useMemo(
    () =>
      [...searchParams.getAll("color")]
        .sort((a, b) => a.localeCompare(b))
        .join("\u0001"),
    [searchParams]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [categorySlug, itemsPerPage, sortBy, colorFilterSignature]);

  const prevCategorySlugRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (
      prevCategorySlugRef.current !== undefined &&
      prevCategorySlugRef.current !== categorySlug
    ) {
      setSearchParams(
        (prev) => {
          if (prev.getAll("color").length === 0) return prev;
          const next = new URLSearchParams(prev);
          next.delete("color");
          return next;
        },
        { replace: true }
      );
    }
    prevCategorySlugRef.current = categorySlug;
  }, [categorySlug, setSearchParams]);

  useEffect(() => {
    if (categorySlug) {
      setIsCategoryTransitioning(true);
    } else {
      setIsCategoryTransitioning(false);
    }
  }, [categorySlug]);
 
  useEffect(() => {
    if (
      categorySlug &&
      !categoryLoading &&
      !categoryPending &&
      categoryData &&
      categoryData.slug === categorySlug
    ) {
      setIsCategoryTransitioning(false);
    }
  }, [categorySlug, categoryData, categoryLoading, categoryPending]);
 
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sortMenuRef.current &&
        !sortMenuRef.current.contains(event.target as Node)
      ) {
        setShowSortMenu(false);
      }
    };
 
    if (showSortMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
 
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showSortMenu]);
 
  // ======================
  // PRODUCTS DATA (API only — no static catalog)
  // ======================
  const products = useMemo(() => {
    if (!categorySlug || isCategoryTransitioning) return [];

    if (
      !categoryPending &&
      !categoryLoading &&
      categoryData &&
      categoryData.slug === categorySlug &&
      Array.isArray(categoryData.products)
    ) {
      return categoryData.products.map((product) => ({
        id: product.id,
        slug: product.slug,
        image: typeof product.image === "string" ? product.image : "",
        name: product.name,
        price: typeof product.price === "number" ? product.price : 0,
        rating: 4.5,
        colors: Array.isArray(product.colors) && product.colors.length > 0 ? product.colors : [],
      }));
    }

    return [];
  }, [
    categorySlug,
    categoryData,
    categoryLoading,
    categoryPending,
    isCategoryTransitioning,
  ]);

  const totalProducts = useMemo(() => {
    if (!categorySlug) return 0;
    if (!categoryLoading && !categoryPending && categoryData) {
      return categoryData.totalCount ?? 0;
    }
    return 0;
  }, [categorySlug, categoryData, categoryLoading, categoryPending]);

  const effectivePageSize = Math.min(itemsPerPage, 100);
  const totalPages = Math.max(1, Math.ceil(totalProducts / effectivePageSize) || 1);
  const startIndex = (currentPage - 1) * effectivePageSize;

  const currentProducts = products;

  const displayedProducts = useMemo(() => {
    const filters = searchParams.getAll("color");
    if (!filters.length) return currentProducts;
    return currentProducts.filter((p) =>
      (p.colors ?? []).some((pc) => filters.some((f) => colorsMatch(pc, f)))
    );
  }, [currentProducts, colorFilterSignature]);

  const hasColorFilter = colorFilterSignature.length > 0;

  const availableColorsOnPage = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of products) {
      for (const c of p.colors ?? []) {
        const key = HEX_COLOR.test(c.trim())
          ? expandHexForCompare(c)
          : c.trim().toLowerCase();
        if (!seen.has(key)) seen.set(key, c);
      }
    }
    return [...seen.values()].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );
  }, [products]);

  const toggleColorFilter = useCallback(
    (token: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const existing = prev.getAll("color");
          const isOn = existing.some((e) => colorsMatch(e, token));
          next.delete("color");
          if (isOn) {
            for (const e of existing) {
              if (!colorsMatch(e, token)) next.append("color", e);
            }
          } else {
            for (const e of existing) next.append("color", e);
            next.append("color", token);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const applyCategoryFromDrawer = useCallback(
    (slug: string) => {
      const next = new URLSearchParams();
      next.set("category", slug);
      if (sortBy !== "recommended") next.set("sort", sortBy);
      if (viewMode === "list") next.set("view", "list");
      navigate({ pathname: "/products", search: next.toString() });
      setShowFilters(false);
    },
    [navigate, sortBy, viewMode]
  );

  const pageTitle = useMemo(() => {
    if (!categorySlug) return "Products";
    if (!categoryLoading && !categoryPending && categoryData) return categoryData.name;
    return "Products";
  }, [categorySlug, categoryData, categoryLoading, categoryPending]);

  const categoryFetchFailed = categorySlug && categoryError && !categoryPending && !categoryLoading;

  return (
    <div className="min-h-screen bg-[#EDEDED]">
      {/* HEADER */}
      <div className="bg-white border-b border-border">
        <Header />
      </div>
 
      {/* HERO — copy from category API when a category is selected */}
      <div className="relative h-[420px] w-full overflow-hidden">
        <img
          src={heroSmartLock}
          alt=""
          className="absolute inset-0 h-[600px] w-full max-w-[1920px] object-cover opacity-100"
        />
        <div className="absolute inset-0 bg-black/60" />

        <div className="section-container relative z-10 flex h-full items-center">
          <div className="max-w-xl text-white">
            {!categorySlug ? (
              <>
                <h1
                  className="mb-4 text-[40px] font-bold leading-[100%] tracking-[-0.03em] md:text-[64px]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  Shop
                </h1>
                <p
                  className="text-[16px] font-normal leading-[100%] tracking-[0em] md:text-[20px]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  Select a category from the header to browse products from your catalog.
                </p>
              </>
            ) : categoryFetchFailed ? (
              <>
                <h1
                  className="mb-4 text-[40px] font-bold leading-[100%] tracking-[-0.03em] md:text-[64px]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  Products
                </h1>
                <p
                  className="text-[16px] font-normal leading-[130%] md:text-[20px]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  {categoryQueryError instanceof Error
                    ? categoryQueryError.message
                    : "Could not load this category. Check your connection."}
                </p>
              </>
            ) : categoryPending || categoryLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-14 w-full max-w-md bg-white/20" />
                <Skeleton className="h-5 w-full max-w-lg bg-white/15" />
                <Skeleton className="h-5 w-[66%] max-w-md bg-white/15" />
              </div>
            ) : (
              <>
                <h1
                  className="mb-4 text-[40px] font-bold leading-[100%] tracking-[-0.03em] md:text-[64px]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  {categoryData?.name ?? pageTitle}
                </h1>
                <p
                  className="text-[16px] font-normal leading-[130%] tracking-[0em] md:text-[20px]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  {plainTextFromRichContent(categoryData?.description) ||
                    `Browse ${categoryData?.name ?? "this category"} below.`}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
 
      {/* MAIN */}
      <main className="-mt-20 relative z-20">
        <div className="bg-white rounded-t-[26px] px-6 md:px-10 pt-10 pb-14">
          <div className="section-container">
            {/* TITLE */}
            <div className="mb-8">
              <h2
                className="mb-6 text-[28px] md:text-[42px] font-bold leading-[100%]"
                style={{ fontFamily: "Helvetica" }}
              >
                {pageTitle}
                <span
                  className="ml-2 text-[18px] md:text-[24px] font-normal text-[#8B8B8B]"
                  style={{ fontFamily: "Helvetica" }}
                >
                  ({totalProducts} products)
                </span>
              </h2>
 
              {/* Filters drawer + view layout + sort (Saleor-backed list) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters(true)}
                    className="min-w-[138px] h-[42px] rounded-[16px] border border-[#3B1550] bg-white px-[30px] flex items-center justify-center gap-[8px] text-[#3B1550]"
                    style={{ fontFamily: "Helvetica" }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="15"
                      viewBox="0 0 18 15"
                      fill="none"
                    >
                      <line x1="1" y1="4" x2="17" y2="4" stroke="#3B1550" strokeWidth="1.8" />
                      <circle cx="5" cy="4" r="2" fill="#3B1550" />
                      <line x1="1" y1="11" x2="17" y2="11" stroke="#3B1550" strokeWidth="1.8" />
                      <circle cx="13" cy="11" r="2" fill="#3B1550" />
                    </svg>
                    <span className="text-[16px] font-bold leading-[100%]">Filters</span>
                  </button>

                  <div
                    className="flex h-[42px] overflow-hidden rounded-[14px] border border-[#3B1550] bg-white"
                    role="group"
                    aria-label="Product layout"
                  >
                    <button
                      type="button"
                      onClick={() => setViewInUrl("grid")}
                      aria-pressed={viewMode === "grid"}
                      aria-label="Grid view"
                      className={`flex h-full w-11 items-center justify-center transition-colors ${
                        viewMode === "grid"
                          ? "bg-[#3B1550] text-white"
                          : "text-[#3B1550] hover:bg-[#F4F0F8]"
                      }`}
                    >
                      <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewInUrl("list")}
                      aria-pressed={viewMode === "list"}
                      aria-label="List view"
                      className={`flex h-full w-11 items-center justify-center border-l border-[#3B1550] transition-colors ${
                        viewMode === "list"
                          ? "bg-[#3B1550] text-white"
                          : "text-[#3B1550] hover:bg-[#F4F0F8]"
                      }`}
                    >
                      <List className="h-[18px] w-[18px]" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                <div className="relative" ref={sortMenuRef}>
                  <button
                    onClick={() => setShowSortMenu((prev) => !prev)}
                    className="min-w-[177px] h-[42px] rounded-[14px] border border-[#3B1550] px-4 flex items-center justify-between text-[#3B1550] bg-white"
                    style={{ fontFamily: "Helvetica" }}
                  >
                    <span className="text-[16px] font-normal leading-[100%]">
                      Sort By:{" "}
                      <span className="font-bold">{SORT_OPTION_LABELS[sortBy]}</span>
                    </span>
 
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="ml-2"
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
 
                  {showSortMenu && (
                    <div className="absolute right-0 top-[calc(100%+10px)] w-[300px] rounded-[28px] bg-gradient-to-br from-[#31104F] to-[#4B1D67] text-white px-5 py-6 shadow-2xl z-40">
                      <div className="flex items-center justify-between mb-5">
                        <p className="text-[13px] tracking-wide uppercase text-white/90">
                          Sort By
                        </p>
                        <button
                          onClick={() => setShowSortMenu(false)}
                          className="w-10 h-10 rounded-full bg-white text-[#2A123D] flex items-center justify-center"
                          aria-label="Close sort menu"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
 
                      <div className="flex flex-col gap-2.5">
                        {PRODUCT_SORT_MODES.map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => {
                              setSortInUrl(value);
                              setShowSortMenu(false);
                            }}
                            className={`text-left text-[18px] leading-[1.25] ${
                              sortBy === value ? "text-white" : "text-white/60"
                            }`}
                          >
                            {SORT_OPTION_LABELS[value]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
 
            {/* LOADER / PRODUCTS */}
            {!categorySlug ? (
              <p className="py-16 text-center text-muted-foreground">
                Select a category from the header to see products here.
              </p>
            ) : categoryPending || categoryLoading ? (
              <ProductGridSkeleton viewMode={viewMode} count={itemsPerPage} />
            ) : categoryFetchFailed ? (
              <ProductGridSkeleton
                viewMode={viewMode}
                count={itemsPerPage}
                state="error"
                message={
                  categoryQueryError instanceof Error
                    ? categoryQueryError.message
                    : "Could not load products. Check your connection."
                }
              />
            ) : currentProducts.length > 0 && displayedProducts.length > 0 ? (
              <ProductGrid products={displayedProducts} viewMode={viewMode} />
            ) : currentProducts.length > 0 ? (
              <p className="py-16 text-center text-muted-foreground">
                No products match the selected colors on this page. Clear color filters in the
                sidebar or try another page.
              </p>
            ) : (
              <p className="py-16 text-center text-muted-foreground">No products in this category.</p>
            )}

            {/* PAGINATION */}
            {categorySlug &&
              !categoryPending &&
              !categoryLoading &&
              !categoryFetchFailed &&
              currentProducts.length > 0 && (
              <div className="mt-12 border-t border-[#E5E5E5] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="border rounded-md px-3 py-2 bg-white"
                  >
                    <option value={15}>15</option>
                    <option value={30}>30</option>
                    <option value={50}>50</option>
                  </select>
 
                  <span>
                    {hasColorFilter ? (
                      <>
                        {displayedProducts.length} match
                        {displayedProducts.length === 1 ? "" : "es"} on this page · {totalProducts} in
                        category
                      </>
                    ) : (
                      <>
                        Showing {startIndex + 1} to{" "}
                        {Math.min(startIndex + currentProducts.length, totalProducts)} of{" "}
                        {totalProducts}
                      </>
                    )}
                  </span>
                </div>
 
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="w-9 h-9 border rounded-lg"
                  >
                    «
                  </button>
 
                  <button
                    onClick={() =>
                      setCurrentPage((p) => Math.max(1, p - 1))
                    }
                    disabled={currentPage === 1}
                    className="w-9 h-9 border rounded-lg"
                  >
                    ‹
                  </button>
 
                  {Array.from(
                    { length: Math.min(5, totalPages) },
                    (_, i) => {
                      const pageNum =
                        totalPages <= 5
                          ? i + 1
                          : currentPage <= 3
                            ? i + 1
                            : currentPage >= totalPages - 2
                              ? totalPages - 4 + i
                              : currentPage - 2 + i;
 
                      return (
                        <button
                          key={pageNum}
                          onClick={() =>
                            setCurrentPage(pageNum)
                          }
                          className={`w-9 h-9 rounded-lg border ${currentPage === pageNum
                            ? "bg-[#4B1D67] text-white"
                            : "bg-white"
                            }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                  )}
 
                  <button
                    onClick={() =>
                      setCurrentPage((p) =>
                        Math.min(totalPages, p + 1)
                      )
                    }
                    disabled={currentPage === totalPages}
                    className="w-9 h-9 border rounded-lg"
                  >
                    ›
                  </button>
 
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="w-9 h-9 border rounded-lg"
                  >
                    »
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
 
      {/* FILTER SIDEBAR */}
      <div
        className={`fixed inset-0 z-50 transition-all duration-300 ${showFilters ? "visible" : "invisible"
          }`}
      >
        <div
          onClick={() => setShowFilters(false)}
          className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${showFilters ? "opacity-100" : "opacity-0"
            }`}
        />
 
        <div
          className={`absolute left-3 top-1/2 -translate-y-1/2 w-[320px] max-w-[92vw] h-[92vh] bg-[#F7F7F7] border border-[#D9D9D9] rounded-2xl shadow-[0_20px_48px_rgba(0,0,0,0.24)] transform transition-transform duration-300 ${showFilters
            ? "translate-x-0"
            : "-translate-x-full"
            } overflow-hidden`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#E3E3E3]">
            <h2 className="text-[32px] font-semibold leading-none text-[#171717]">
              Filters
            </h2>
            <button
              onClick={() => setShowFilters(false)}
              className="w-9 h-9 rounded-full border border-[#D8D8D8] text-[18px] leading-none flex items-center justify-center bg-[#F3F3F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
 
          <div className="h-[calc(100%-72px)] flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto min-h-0">
            {/* Categories (Saleor) */}
            <div className="px-5 py-5 border-b border-[#E4E4E4]">
              <button
                type="button"
                onClick={() => setDrawerCategoriesOpen((o) => !o)}
                className="flex w-full items-center justify-between rounded-md py-1 text-left outline-none hover:bg-black/[0.04] focus-visible:ring-2 focus-visible:ring-[#3B1550]/30"
                aria-expanded={drawerCategoriesOpen}
              >
                <h3 className="font-semibold text-[14px] text-[#1E1E1E]">Categories</h3>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-[#8A8A8A] transition-transform duration-200",
                    drawerCategoriesOpen && "-rotate-180"
                  )}
                  aria-hidden
                />
              </button>
              {drawerCategoriesOpen ? (
              <div className="mt-3 space-y-3">
                {categoriesLoading ? (
                  <>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-2.5">
                        <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
                        <Skeleton className="h-3 flex-1 max-w-[200px]" />
                      </div>
                    ))}
                  </>
                ) : categories.length === 0 ? (
                  <p className="text-[12px] text-[#8A8A8A]">No categories available.</p>
                ) : (
                  <>
                    {categories.map((c) => {
                      const selected = categorySlug === c.slug;
                      return (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => applyCategoryFromDrawer(c.slug)}
                          className="flex w-full items-center gap-2.5 text-left"
                        >
                          <div
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              selected ? "border-[#4B1D67] bg-[#4B1D67]" : "border-[#ECECEC] bg-[#ECECEC]"
                            }`}
                          >
                            {selected ? <Check className="h-2.5 w-2.5 text-white" /> : null}
                          </div>
                          <span className="text-[12px] text-[#202020]">{c.name}</span>
                        </button>
                      );
                    })}
                    {hasMoreCategories && (
                      <button
                        type="button"
                        onClick={loadMoreCategories}
                        disabled={categoriesLoadingMore}
                        className="mt-1 text-[11px] font-semibold text-[#4B1D67] underline-offset-2 hover:underline disabled:opacity-50"
                      >
                        {categoriesLoadingMore ? "Loading..." : "See more"}
                      </button>
                    )}
                  </>
                )}
              </div>
              ) : null}
            </div>

            <div className="px-5 py-5 border-b border-[#E4E4E4]">
              <button
                type="button"
                onClick={() => setDrawerPriceOpen((o) => !o)}
                className="flex w-full items-center justify-between rounded-md py-1 text-left outline-none hover:bg-black/[0.04] focus-visible:ring-2 focus-visible:ring-[#3B1550]/30"
                aria-expanded={drawerPriceOpen}
              >
                <h3 className="font-semibold text-[14px] text-[#1E1E1E]">Price</h3>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-[#8A8A8A] transition-transform duration-200",
                    drawerPriceOpen && "-rotate-180"
                  )}
                  aria-hidden
                />
              </button>
              {drawerPriceOpen ? (
              <>
              <p className="mb-3 mt-3 text-[11px] leading-snug text-[#8A8A8A]">
                Sorts the whole category via Saleor (same as the top Sort menu).
              </p>
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setSortInUrl("price_low");
                    setShowFilters(false);
                  }}
                  className="flex w-full items-center gap-2.5 text-left"
                >
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      sortBy === "price_low"
                        ? "border-[#4B1D67] bg-[#4B1D67]"
                        : "border-[#ECECEC] bg-[#ECECEC]"
                    }`}
                  >
                    {sortBy === "price_low" ? <Check className="h-2.5 w-2.5 text-white" /> : null}
                  </div>
                  <span className="text-[12px] text-[#202020]">Price: Low to High</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortInUrl("price_high");
                    setShowFilters(false);
                  }}
                  className="flex w-full items-center gap-2.5 text-left"
                >
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      sortBy === "price_high"
                        ? "border-[#4B1D67] bg-[#4B1D67]"
                        : "border-[#ECECEC] bg-[#ECECEC]"
                    }`}
                  >
                    {sortBy === "price_high" ? <Check className="h-2.5 w-2.5 text-white" /> : null}
                  </div>
                  <span className="text-[12px] text-[#202020]">Price: High to Low</span>
                </button>
              </div>
              </>
              ) : null}
            </div>

            {categorySlug ? (
              <div className="px-5 py-5 border-b border-[#E4E4E4]">
                <button
                  type="button"
                  onClick={() => setDrawerColorOpen((o) => !o)}
                  className="flex w-full items-center justify-between rounded-md py-1 text-left outline-none hover:bg-black/[0.04] focus-visible:ring-2 focus-visible:ring-[#3B1550]/30"
                  aria-expanded={drawerColorOpen}
                >
                  <h3 className="font-semibold text-[14px] text-[#1E1E1E]">Color</h3>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-[#8A8A8A] transition-transform duration-200",
                      drawerColorOpen && "-rotate-180"
                    )}
                    aria-hidden
                  />
                </button>
                {drawerColorOpen ? (
                <>
                <p className="mb-3 mt-3 text-[11px] leading-snug text-[#8A8A8A]">
                  Filter this page only (Saleor facet query not wired yet). Change page to see more
                  swatches.
                </p>
                {categoryPending || categoryLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-2.5">
                        <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
                        <Skeleton className="h-3 flex-1 max-w-[160px]" />
                      </div>
                    ))}
                  </div>
                ) : availableColorsOnPage.length === 0 ? (
                  <p className="text-[12px] text-[#8A8A8A]">No color swatches on this page.</p>
                ) : (
                  <div className="space-y-3">
                    {availableColorsOnPage.map((colorToken) => {
                      const selected = searchParams
                        .getAll("color")
                        .some((f) => colorsMatch(f, colorToken));
                      const isHex = HEX_COLOR.test(colorToken.trim());
                      const stableKey = isHex
                        ? expandHexForCompare(colorToken)
                        : colorToken.trim().toLowerCase();
                      return (
                        <button
                          key={stableKey}
                          type="button"
                          onClick={() => toggleColorFilter(colorToken)}
                          className="flex w-full items-center gap-2.5 text-left"
                        >
                          <div
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              selected ? "border-[#4B1D67] bg-[#4B1D67]" : "border-[#ECECEC] bg-[#ECECEC]"
                            }`}
                          >
                            {selected ? <Check className="h-2.5 w-2.5 text-white" /> : null}
                          </div>
                          {isHex ? (
                            <span
                              className="h-5 w-5 shrink-0 rounded-full border border-[#D0D0D0] shadow-sm"
                              style={{ backgroundColor: colorToken }}
                              aria-hidden
                            />
                          ) : null}
                          <span className="text-[12px] text-[#202020]">{colorToken}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                </>
                ) : null}
              </div>
            ) : null}
            </div>

            <div className="px-5 py-4 border-t border-[#E4E4E4] bg-[#F7F7F7] rounded-b-2xl">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    navigate("/products");
                    setShowFilters(false);
                  }}
                  className="h-10 rounded-[12px] bg-[#E7E4EB] text-[#3B1550] text-[13px] font-semibold"
                >
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="h-10 rounded-[12px] bg-[#3B1550] text-white text-[13px] font-semibold"
                >
                  Show Results ({hasColorFilter ? displayedProducts.length : totalProducts})
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
 
      <Footer />
    </div>
  );
};
 
export default Products;
 