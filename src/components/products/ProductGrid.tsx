import ProductListCard from "./ProductListCard";
 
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
 
interface ProductGridProps {
  products: Product[];
  viewMode: "grid" | "list";
}
 
const ProductGrid = ({ products, viewMode }: ProductGridProps) => {
  if (viewMode === "list") {
    return (
      <div className="flex flex-col gap-4">
        {products.map((product) => (
          <ProductListCard key={product.id} product={product} variant="list" />
        ))}
      </div>
    );
  }
 
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-3.5">
      {products.map((product) => (
        <ProductListCard key={product.id} product={product} variant="grid" />
      ))}
    </div>
  );
};
 
export default ProductGrid;