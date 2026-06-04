
import icon1 from "../assets/free-installation.svg";
import icon2 from "../assets/free-delivery.svg";
import icon3 from "../assets/warranty.svg";
import icon4 from "../assets/hassle-free return.svg";
const ExclusiveBenefits = () => {
  const icons = [
    { src: icon1, text: "Free Installation" },
    { src: icon2, text: "Free Delivery" },
    { src: icon3, text: "2 Year Warranty" },
    { src: icon4, text: "Hassle-Free Return" },
  ];
  return (
    <div className="bg-[#EBE8EE] rounded-[16px] p-[25px] ">
    
      <h1 className="text-[32px] font-bold text-center pt-5 pb-10">
       Exclusive Benefits
      </h1>

      
      <div className="grid grid-cols-2 gap-6 pb-10">
        {icons.map((icon, index) => (
          <div key={index} className="flex flex-col items-center gap-4 pb-5">
            <img src={icon.src} alt={icon.text} className="w-12 h-12" />
            <p className="text-center text-[20px]">{icon.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ExclusiveBenefits;