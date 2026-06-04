import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useMemo } from "react";
import ProductCard from "./ProductCard";
import { Button } from "@/components/ui/button";

interface Product {
  id: number | string;
  image: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  discount?: number;
  colors?: string[];
}

interface ProductCarouselProps {
  title: string;
  products: Product[];
}

const ProductCarousel = ({ title, products }: ProductCarouselProps) => {
  const VISIBLE_COUNT = 5;

  const [currentIndex, setCurrentIndex] = useState(0);

  const maxIndex = products.length > VISIBLE_COUNT ? products.length - VISIBLE_COUNT : 0;

  const canScrollLeft = currentIndex > 0;
  const canScrollRight = currentIndex < maxIndex;

  const visibleProducts = useMemo(
    () => products.slice(currentIndex, currentIndex + VISIBLE_COUNT),
    [products, currentIndex]
  );

  const handlePrev = () => {
    if (!canScrollLeft) return;
    setCurrentIndex((prev) => prev - 1);
  };

  const handleNext = () => {
    if (!canScrollRight) return;
    setCurrentIndex((prev) => prev + 1);
  };

  if (!products.length) {
    return null;
  }

  return (
    <section className="product-carousel-space">
      <div className="section-container max-w-full  pr-0 ">
        <div className="flex items-center justify-between mb-8">
          <h2
            className="max-w-[453px] text-[28px] md:text-[36px] lg:text-[42px] font-bold leading-[1] tracking-[0em] text-[#111111]"
            style={{
              fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            {title}
          </h2>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full w-10 h-10 border-border hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={handlePrev}
              disabled={!canScrollLeft}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full w-10 h-10 border-border hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={handleNext}
              disabled={!canScrollRight}
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="flex overflow-x-auto scrollbar-hide gap-4">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductCarousel;
