import vector1 from "@/icons/vector1.svg";
import vector2 from "@/icons/vector2.svg";
import vector3 from "@/icons/vector3.svg";
import vector4 from "@/icons/vector4.svg";
const FeaturesSection = () => {
  const features = [
    {
      icon: vector1,
      title: "100% Genuine Products",
      description: "Authentic products sourced directly from Zeyra.",
    },
    {
      icon: vector2,
      title: "Authorized Zeyra Reseller",
      description: "Official reseller with full warranty support.",
    },
    {
      icon: vector3,
      title: "Fast & Secure Shipping",
      description: "Quick, safe, and fully tracked delivery.",
    },
    {
      icon: vector4,
      title: "Order Assistance",
      description: "Assistance from Zeyra order placement to delivery.",
    },
  ];

  return (
    <section className="features-section bg-background">
      <div className="section-container px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-6 md:gap-8 lg:gap-10 xl:gap-12">
          {features.map((feature, index) => (
            <div
              key={index}
              className="flex flex-col items-center text-center sm:items-start sm:text-left"
            >
              <div className="mb-3 sm:mb-3 md:mb-4 w-[50px] h-[50px] rounded-[10px]  from-[#3B1550] to-[#7921A9] flex items-center justify-center flex-shrink-0">
                <img
                  src={feature.icon}
                  alt={feature.title}
                  className="features-section-icon"
                />
              </div>
              <h3
                className="features-section-title "
                style={{
                  fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                }}
              >
                {feature.title}
              </h3>
              <p
                className="features-section-description"
                style={{
                  fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                }}
              >
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
