import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import btnIcon from "@/icons/btn-icon.svg";
interface PromotionalBannerProps {
  backgroundImage: string;
  title: string;
  subtitle?: string;
  buttonText: string;
  variant?: "full" | "half";
  align?: "left" | "right";
  overlayColor?: string;
}

const ProductPromotionalBanner = ({
  backgroundImage,
  title,
  subtitle,
  // buttonText,
  variant = "full",
  align = "left",
  overlayColor = "from-black/70 via-black/40 to-black/10",
}: PromotionalBannerProps) => {
  const isHalf = variant === "half";
  const isRight = align === "right";

  return (
    <div
      className="relative overflow-hidden rounded-2xl w-full max-w-[1599.33px] mx-auto h-[260px] sm:h-[320px] md:h-[400px] lg:h-[500px]"
    >
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${backgroundImage})`,width:"1199.33px" }}
      >
        <div
          className={`absolute inset-0 bg-gradient-to-r ${overlayColor}`}
        />
      </div>

      <div
        className={`relative h-full flex items-center p-6 md:p-10 ${
          isRight ? "justify-end text-right" : "justify-start text-left"
        }`}
      >
        <div className="w-full max-w-[380px]">
          <h3
            className="w-full mb-3 text-[26px] sm:text-[32px] md:text-[40px] lg:text-[48px] font-bold leading-[1.1] tracking-[-0.03em] text-white text-left shadow-[0_4px_4px_rgba(0,0,0,0.15)]"
            style={{
              fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              className="mb-6 w-full max-w-[300px] text-[14px] sm:text-[16px] md:text-[18px] font-normal leading-[1.4] tracking-[0em] text-white text-left shadow-[0_4px_4px_rgba(0,0,0,0.15)]"
              style={{
                fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              }}
            >
              {subtitle}
            </p>
          )}
            {/* <Button
                className="inline-flex items-center p-0 bg-transparent hover:bg-transparent shadow-none border-none group"
            >
                <span
                className="flex items-center justify-center h-[48px] md:h-[56px] px-[20px] md:px-[30px] rounded-[16px] border border-white text-white text-[14px] sm:text-[16px] md:text-[18px] font-normal leading-[1] tracking-[0em] bg-transparent backdrop-blur-[2px] transition-colors duration-300"
                style={{
                    fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                }}
                >
                {buttonText}
                </span>
                <span className="flex items-center justify-center w-[48px] h-[48px] md:w-[56px] md:h-[56px] -ml-[8px] md:-ml-[10px] rounded-[16px] bg-white text-[#3B1550] transform transition-transform duration-300 group-hover:-translate-x-1">
                <img src={btnIcon} alt="arrow right" className="w-20 h-20" />
                </span>
            </Button> */}
        </div>
      </div>
    </div>
  );
};

export default ProductPromotionalBanner;
