import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroVideo from "@/assets/hero-video.mp4";
import btnIcon from "@/icons/btn-icon.svg";

interface HeroSectionProps {
  backgroundImage?: string;
  backgroundVideo?: string;
  title: string;
  subtitle?: string;
  buttonText: string;
  align?: "left" | "center";
  useVideo?: boolean;
}

const HeroSection = ({ 
  backgroundImage, 
  backgroundVideo,
  title, 
  subtitle, 
  buttonText,
  align = "center",
  useVideo = false
}: HeroSectionProps) => {
  return (
    <section className="relative w-full h-[600px] md:h-[700px] lg:h-[112vh] overflow-hidden">
      {useVideo ? (
        <>
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src={backgroundVideo || heroVideo} type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 via-foreground/40 to-foreground/30" />
        </>
      ) : (
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/60 to-foreground/20" />
        </div>
      )}
      
      <div className={`section-container relative h-full flex items-center pt-20 ${
        align === "center" ? "justify-center text-center" : "justify-start text-left"
      }`}>
        <div className="max-w-[1060px] animate-fade-in mx-auto">
          <h2
            className="mb-6 text-[40px] md:text-[72px] lg:text-[100px] leading-[1] tracking-[-0.03em] text-white text-center shadow-[0_4px_4px_rgba(0,0,0,0.15)] hero-title"
          >
            {title}
          </h2>
          {subtitle && (
            <p
              className="mb-20  max-w-[1330px] mx-auto text-[16px] md:text-[18px] lg:text-[20px] font-normal leading-[1] tracking-[0em] text-white text-center shadow-[0_4px_4px_rgba(0,0,0,0.15)]"
              style={{
                fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              }}
            >
              {subtitle}
            </p>
          )}
          <Button
            className="inline-flex items-center p-0 bg-transparent hover:bg-transparent shadow-none border-none group"
          >
            <span
              className="flex items-center justify-center h-[56px] px-[30px] rounded-[16px] bg-[#3B1550] text-white text-[16px] md:text-[18px] font-normal leading-[1] tracking-[0em]"
              style={{
                fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              }}
            >
              {buttonText}
            </span>
            <span className="flex items-center justify-center w-[72px] h-[56px] -ml-[12px] rounded-[12px] bg-white text-[#3B1550] transform transition-transform duration-300 group-hover:-translate-x-1">
              <img src={btnIcon} alt="arrow right" className="w-20 h-20" />
            </span>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
