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
  buttonWidth?: string;
}

const PromotionalBanner = ({
  backgroundImage,
  title,
  subtitle,
  buttonText,
  variant = "full",
  align = "left",
  overlayColor = "from-navy/40 to-navy/20",
  buttonWidth = "146px"
}: PromotionalBannerProps) => {
  const isHalf = variant === "half";
  const isRight = align === "right";

  return (
    <div
      className="relative overflow-hidden rounded-2xl w-full max-w-[1199.33px] mx-auto h-[260px] sm:h-[320px] md:h-[400px] lg:h-[600px]"
    >
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${backgroundImage})`, width:!isHalf ? "1199.33px" : "100%" }}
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
        <div className="w-full max-w-[380px] ml-10">
          <h3
            className="promotional-banner-title text-white text-left"
            style={{
              fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              className="promotional-banner-subtitle text-white text-left"
              style={{
                fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              }}
            >
              {subtitle}
            </p>
          )}
          <div className="promotional-banner-button-container">
            <Button
              className="inline-flex items-center p-0 bg-transparent hover:bg-transparent shadow-none border-none group promotional-banner-button"
              
            >
              <span
                className="flex promotional-banner-button-text"
                style={{
                  fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                }}
              >
                {buttonText}
              </span>
            </Button>
            <span className="promotional-banner-button-icon">
                {/* <ArrowRight className="w-4 h-4 md:w-5 md:h-5 text-[#3B1550]" /> */}
                <img src={btnIcon} alt="arrow right" />
              </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PromotionalBanner;
