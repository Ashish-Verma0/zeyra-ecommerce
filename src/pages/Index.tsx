import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import ProductCarousel from "@/components/ProductCarousel";
import ProductCarouselSkeleton from "@/components/ProductCarouselSkeleton";
import PromotionalBanner from "@/components/PromotionalBanner";
import CompatibilitySection from "@/components/CompatibilitySection";
import FeaturesSection from "@/components/FeaturesSection";
import Footer from "@/components/Footer";

import heroSmartLock from "@/assets/hero-smart-lock.jpg";
import bannerSmartHome from "@/assets/banner-2.png";
import bannerSmartLocks from "@/assets/banner-smart-locks.jpg";
import bannerSecurity from "@/assets/banner-3.jpg";
import bannerSpeakers from "@/assets/banner-4.jpg";
import bannerLaptops from "@/assets/laptop-bg.jpg";
import bannerPos from "@/assets/pos-bg.jpg";

import { useCategories } from "@/hooks/useCategories";
import { useCategoryProducts } from "@/hooks/useCategoryProducts";
import { useMemo, useCallback } from "react";

const NETWORK_FALLBACK = "Could not load. Check your connection and try again.";

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : NETWORK_FALLBACK;
}

const Index = () => {
  const { categories, isLoading: categoriesLoading, error: categoriesError } = useCategories();

  const targetCategorySlugs = useMemo(() => {
    if (!categories || categories.length === 0) return [];

    const slugs: string[] = [];
    const targetNames = ["accessories", "apparel", "sneakers", "headware", "headwear"];

    categories.forEach((category) => {
      const slug = category.slug.toLowerCase();
      const name = category.name.toLowerCase();

      if (targetNames.some((t) => slug.includes(t) || name.includes(t))) {
        slugs.push(category.slug);
      }
    });

    return slugs;
  }, [categories]);

  const accessoriesSlug = useMemo(
    () => targetCategorySlugs.find((s) => s.includes("accessories")) ?? null,
    [targetCategorySlugs]
  );
  const apparelSlug = useMemo(
    () => targetCategorySlugs.find((s) => s.includes("apparel")) ?? null,
    [targetCategorySlugs]
  );
  const sneakersSlug = useMemo(
    () => targetCategorySlugs.find((s) => s.includes("sneakers")) ?? null,
    [targetCategorySlugs]
  );
  const headwareSlug = useMemo(
    () => targetCategorySlugs.find((s) => s.includes("headware") || s.includes("headwear")) ?? null,
    [targetCategorySlugs]
  );

  const accessoriesData = useCategoryProducts(accessoriesSlug);
  const apparelData = useCategoryProducts(apparelSlug);
  const sneakersData = useCategoryProducts(sneakersSlug);
  const headwareData = useCategoryProducts(headwareSlug);

  const formatProducts = useCallback((categoryData: { products?: unknown[] } | null | undefined) => {
    const list = categoryData?.products;

    if (!Array.isArray(list) || list.length === 0) return [];
    return list.slice(0, 10).map((p: { id: string; slug?: string; image?: string; name: string; price?: number; colors?: string[] }) => ({
      id: p.slug || p.id,
      image: typeof p.image === "string" ? p.image : "",
      name: p.name,
      price: typeof p.price === "number" ? p.price : 0,
      rating: 4.5,
      colors: Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : [],
    }));
  }, []);

  const accessoriesProducts = useMemo(
    () => formatProducts(accessoriesData.categoryData),
    [accessoriesData.categoryData, formatProducts]
  );

  const apparelProducts = useMemo(
    () => formatProducts(apparelData.categoryData),
    [apparelData.categoryData, formatProducts]
  );

  const sneakersProducts = useMemo(
    () => formatProducts(sneakersData.categoryData),
    [sneakersData.categoryData, formatProducts]
  );

  const headwareProducts = useMemo(
    () => formatProducts(headwareData.categoryData),
    [headwareData.categoryData, formatProducts]
  );

  const categoriesGateSkeleton = categoriesLoading || categoriesError != null;

  const renderCarouselSlot = (
    slug: string | null,
    query: {
      isPending: boolean;
      isError: boolean;
      error: Error | null;
      categoryData: ReturnType<typeof useCategoryProducts>["categoryData"];
    },
    products: ReturnType<typeof formatProducts>
  ) => {
    if (categoriesGateSkeleton) {
      return (
        <ProductCarouselSkeleton
          state={categoriesError != null ? "error" : "loading"}
          message={categoriesError != null ? errorText(categoriesError) : undefined}
        />
      );
    }

    if (!slug) return null;

    const listEmpty = !query.categoryData?.products?.length;
    if (query.isPending || (query.isError && listEmpty)) {
      return (
        <ProductCarouselSkeleton
          state={query.isError ? "error" : "loading"}
          message={query.isError ? errorText(query.error) : undefined}
        />
      );
    }

    if (products.length > 0) {
      return (
        <ProductCarousel
          title={query.categoryData?.name ?? "Featured"}
          products={products}
        />
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <HeroSection
        backgroundImage={heroSmartLock}
        title="Intelligent Tech for Everyday Use"
        subtitle="Upgrade your home or business with smart devices at special prices—only for a limited time."
        buttonText="View latest collection"
        useVideo={true}
      />

      <main className="-mt-20 relative z-20">
        <div className="bg-white rounded-t-[32px] pt-0 pb-0">
          {renderCarouselSlot(accessoriesSlug, accessoriesData, accessoriesProducts)}

          <section className=" pb-0">
            <PromotionalBanner
              backgroundImage={bannerSmartLocks}
              title="Smart Locks Designed for Modern Living"
              subtitle="Experience keyless access, remote control, and enhanced protection."
              buttonText="Shop smart locks"
              variant="full"
              buttonWidth="199px"
            />
          </section>

          {renderCarouselSlot(apparelSlug, apparelData, apparelProducts)}

          <section className="section-container pb-10">
            <PromotionalBanner
              backgroundImage={bannerSmartHome}
              title="Transform Your Home with Smart Technology"
              subtitle="Appliances that bring convenience, safety, and efficiency together."
              buttonText="Shop & explore"
              variant="full"
              buttonWidth="184px"
            />
          </section>

          <section className="section-container pb-10">
            <div className="grid md:grid-cols-2 gap-6">
              <PromotionalBanner
                backgroundImage={bannerSecurity}
                title="Smarter Security for Your Home"
                subtitle="Reliable, connected security for every corner of your home."
                buttonText="Shop & explore"
                variant="half"
                buttonWidth="184px"
              />
              <PromotionalBanner
                backgroundImage={bannerSpeakers}
                title="Next-Gen Smart Speakers"
                subtitle="Enjoy music, control devices, and get more done hands-free."
                buttonText="Shop & explore"
                variant="half"
                buttonWidth="184px"
              />
            </div>
          </section>

          <CompatibilitySection />

          {renderCarouselSlot(sneakersSlug, sneakersData, sneakersProducts)}

          <section className="section-container pb-10">
            <PromotionalBanner
              backgroundImage={bannerLaptops}
              title="Next-Gen Laptops, All in One Place"
              subtitle="From everyday essentials to high-performance machines."
              buttonText="Shop laptops"
              variant="full"
              buttonWidth="166px"
            />
          </section>

          {renderCarouselSlot(headwareSlug, headwareData, headwareProducts)}

          <section className="section-container pb-10">
            <PromotionalBanner
              backgroundImage={bannerPos}
              title="Power Your Business with Smart POS"
              subtitle="Advanced machines built for speed, accuracy, and growth."
              buttonText="Shop POS"
              variant="full"
              buttonWidth="146px"
            />
          </section>

          <FeaturesSection />
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
