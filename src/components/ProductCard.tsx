// import { Star } from "lucide-react";
// import { Link } from "react-router-dom";

// interface ProductCardProps {
//   id: number | string;
//   image: string;
//   name: string;
//   price: number;
//   originalPrice?: number;
//   rating: number;
//   discount?: number;
//   colors?: string[];
// }

// const ProductCard = ({ 
//   id,
//   image, 
//   name, 
//   price, 
//   originalPrice, 
//   rating, 
//   discount,
//   colors = ["#1a1a2e", "#2d2d44"]
// }: ProductCardProps) => {
//   const productId = typeof id === "string" ? id : id.toString();
  
//   return (
//     <Link
//       to={`/product/${productId}`}
//       className="bg-white rounded-xl border border-border group cursor-pointer w-[300px] flex-shrink-0 overflow-hidden block"
//     >
//       <div className="relative bg-secondary rounded-t-xl overflow-hidden w-[280px] h-[280px] mx-auto mt-2 p-2">
//       {discount && (
//     <span 
//       className="absolute top-3 left-3 z-10 text-white text-xs font-semibold px-2 py-1.5 rounded-md"
//       style={{ background: `linear-gradient(to right, #3b1550, #641e8b)` }}
//     >
//       Save {discount}%
//     </span>
//   )}
//         <img
//           src={image}
//           alt={name}
//           className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
//         />
//       </div>
      
//       <div className="w-full h-[155px] p-5 bg-white border-t border-border">
//         <div className="inline-flex items-center gap-1.5 mb-2 px-3 py-1 rounded-full border border-[#111111] bg-white">
//           <Star className="w-4 h-4 text-[#3B1550] fill-[#3B1550]" />
//           <span
//             className="text-[16px] font-bold leading-[1] tracking-[0.01em] text-[#3B1550]"
//             style={{
//               fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
//             }}
//           >
//             {rating.toFixed(1)}
//           </span>
//         </div>
        
//         <h3
//           className="max-w-[287px] h-[18px] text-[16px] font-normal leading-[1] tracking-[0em] text-[#111111] line-clamp-2 mb-2"
//           style={{
//             fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
//           }}
//         >
//           {name}
//         </h3>
        
//         <div className="flex items-center gap-2">
//           <span
//             className="min-w-[89px] text-[24px] font-bold leading-[1] tracking-[0.01em] uppercase text-[#3B1550]"
//             style={{
//               fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
//             }}
//           >
//             ${price.toFixed(2)}
//           </span>
//           {originalPrice && (
//             <span
//               className="text-[20px] font-normal leading-[1] tracking-[0.01em] line-through text-[#929292]"
//               style={{
//                 fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
//               }}
//             >
//               ${originalPrice.toFixed(2)}
//             </span>
//           )}
//         </div>
//       </div>
//     </Link>
//   );
// };

// export default ProductCard;

import { Star } from "lucide-react";
import { Link } from "react-router-dom";

interface ProductCardProps {
  id: number | string;
  image: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  discount?: number;
  colors?: string[];
}

const ProductCard = ({
  id,
  image,
  name,
  price,
  originalPrice,
  rating,
  discount,
}: ProductCardProps) => {
  const productId = typeof id === "string" ? id : id.toString();

  return (
    <Link
      to={`/product/${productId}`}
      className="block bg-white rounded-2xl border border-border overflow-hidden hover:shadow-lg flex-shrink-0 w-[280px] "
    >
      {/* ================= IMAGE AREA ================= */}
      <div className="relative bg-white items-center justify-center">
        {discount && (
          <span className="absolute top-2 left-2 text-white px-2 py-2 rounded-[10px] bg-gradient-to-br from-[#3B1550] to-[#7921A9] save-discount-badge">
            Save {discount}%
          </span>
        )}

        <img
          src={image}
          alt={name}
          className=" object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* ================= CONTENT AREA ================= */}
      <div className="px-4 pb-5 mt-5">
        {/* RATING BADGE */}
        <div className="inline-flex items-center review-badge">
          <Star className="review-badge-star fill-[#3B1550] text-[#3B1550]" />
          <span
            className="review-badge-star-text text-[#3B1550]"
            style={{
              fontFamily:
                "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            {rating.toFixed(1)}
          </span>
        </div>

        {/* PRODUCT NAME */}
        <h3
          className="product-name text-[#111111] truncate "
          style={{
            fontFamily:
              "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          {name}
        </h3>

        {/* PRICE */}
        <div className="flex items-center gap-2 mt-5">
          <span
            className="product-price text-[#3B1550]"
            style={{
              fontFamily:
                "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            ${price.toFixed(2)}
          </span>

          {originalPrice && (
            <span
              className="product-price-original text-[#929292]"
              style={{
                fontFamily:
                  "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              }}
            >
              ${originalPrice.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
