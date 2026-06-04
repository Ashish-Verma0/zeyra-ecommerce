import devicesImg from "@/assets/banner-5.png";
import homeIcon from "@/assets/home-icon.svg";
import alexaIcon from "@/assets/alexa-icon.svg";
import googleHomeIcon from "@/assets/google-home-icon.svg";
import samsungSmartThingsIcon from "@/assets/samsung-icon.svg";

const platforms = [
  { name: "Apple Home", icon: homeIcon },
  { name: "Alexa", icon: alexaIcon },
  { name: "Google Home", icon: googleHomeIcon },
  { name: "Samsung SmartThings", icon: samsungSmartThingsIcon },
];

const CompatibilitySection = () => {
  return (
    <section className="relative w-full max-w-[1500px] mx-auto my-6 sm:my-8 bg-gradient-to-r from-[#3B1550] to-[#2F1255] rounded-[16px] sm:rounded-[24px] border-b border-border py-8 sm:py-10 md:py-[40px] flex flex-col justify-center overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 sm:w-64 sm:h-64 md:w-80 md:h-80 opacity-10 sm:opacity-15">
          <div className="absolute top-2 right-2 sm:top-4 sm:right-4 w-10 h-2 sm:w-20 sm:h-4 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute top-2 right-2 sm:top-4 sm:right-4 w-2 h-10 sm:w-4 sm:h-20 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute top-6 right-6 sm:top-12 sm:right-12 w-8 h-2 sm:w-16 sm:h-4 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute top-6 right-6 sm:top-12 sm:right-12 w-2 h-8 sm:w-4 sm:h-16 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute top-10 right-10 sm:top-20 sm:right-20 w-6 h-2 sm:w-12 sm:h-4 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute top-10 right-10 sm:top-20 sm:right-20 w-2 h-6 sm:w-4 sm:h-12 bg-[#2a0f3a] rotate-0"></div>
        </div>
        
        <div className="absolute bottom-0 left-0 w-40 h-40 sm:w-64 sm:h-64 md:w-80 md:h-80 opacity-10 sm:opacity-15">
          <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 w-10 h-2 sm:w-20 sm:h-4 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 w-2 h-10 sm:w-4 sm:h-20 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute bottom-6 left-6 sm:bottom-12 sm:left-12 w-8 h-2 sm:w-16 sm:h-4 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute bottom-6 left-6 sm:bottom-12 sm:left-12 w-2 h-8 sm:w-4 sm:h-16 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute bottom-10 left-10 sm:bottom-20 sm:left-20 w-6 h-2 sm:w-12 sm:h-4 bg-[#2a0f3a] rotate-0"></div>
          <div className="absolute bottom-10 left-10 sm:bottom-20 sm:left-20 w-2 h-6 sm:w-4 sm:h-12 bg-[#2a0f3a] rotate-0"></div>
        </div>
      </div>

      <div className="section-container relative z-10 px-4 sm:px-6 lg:px-8">
        <h2
          className="max-w-[900px] compatibility-section text-center text-white mx-auto"
          style={{
            fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          }}
        >
          Our devices seamlessly compatible with<br className="hidden sm:block" />
          <span className="sm:hidden"> </span>leading smart home platforms.
        </h2>

        <div className="flex justify-center mt-6 mb-6">
          <img
            src={devicesImg}
            alt="Compatible smart home devices"
            className="h-[430px] w-[900px]"
          />
        </div>

        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {platforms.map((platform, index) => (
            <div
              key={index}
              className="flex items-center gap-[10px] compatibility-section-platform"
            >
              {/* <span className="text-lg sm:text-xl md:text-2xl flex-shrink-0">{platform.icon}</span> */}
              <img src={platform.icon} alt={platform.name} className="compatibility-section-platform-icon" />
              <div className="flex flex-col gap-1 overflow-hidden">
                <span
                  className="compatibility-section-platform-text text-black"
                  style={{
                    fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                  }}
                >
                  Works with
                </span>
                <span
                  className="compatibility-section-platform-text-small text-black"
                  style={{
                    fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                  }}
                >
                  {platform.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CompatibilitySection;
