import img1 from "../assets/pdp1.svg";
import img2 from "../assets/pdp2.svg";
import img3 from "../assets/pdp3.svg";
import img4 from "../assets/pdp4.svg";
import pdpBanner from "../assets/pdp-banner-pic.svg";
import saveDevicePower from "../assets/savedevicepower.svg";
import reliableConnection from "../assets/reliable-connection.svg";
import fasterSpeed from "../assets/faster-speed.svg";
import distanceConnectivity from "../assets/distance-connectivity.svg";

const images = [img1, img2, img3, img4];
const icons = [
  { src: saveDevicePower, text: "Save Device Power" },
  { src: fasterSpeed, text: "3x Faster Speed" },
  { src: reliableConnection, text: "More Reliable Connection" },

  { src: distanceConnectivity, text: "Longer Distance Connectivity" },
];
const ProductDetailBanner = () => {
  return (
    <div>
      <div className="container w-full lg:w-4/5 lg:px-4 lg:py-2 mx-auto">
        <div className="flex flex-col lg:flex-row gap-8 mb-10">
          {/* Left Column */}
          <div className="lg:w-1/2">
            <h1 className="text-[30px] md:text-[42px] lg:text-[48px] text-[#111111]  font-bold mb-4 leading-[1.2]">
              Your Security, 
              One Tap from
            
              Anywhere!
            </h1>
            <p className="text-[18px] font-normal">
              Your finger is the key to smarter living. Our smart door lock
              offers multiple access modes, so you can unlock your door the way
              you prefer.{" "}
            </p>
            <p className="pt-6 pb-6 text-[18px] font-normal">
              {" "}
              Need to allow entry while you’re not home? Manage and share access
              instantly through the mobile app.
            </p>{" "}
            <p className="text-[18px] font-normal">
              With complete control in one place, security has never been this
              simple or smart.
            </p>
          </div>

          <div className="lg:w-1/2 grid grid-cols-2 gap-4">
            {images.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`Smart lock ${index + 1}`}
                className="w-full h-auto rounded-lg"
              />
            ))}
          </div>
        </div>
      </div>
      <div className=" mt-6 mb-6 w-[97%] mx-auto sm:h-auto rounded-[24px] bg-[linear-gradient(99.58deg,_#3B1550_0.18%,_#2F1255_99.27%)]">
        <div className="flex flex-col lg:flex-row items-center gap-8 max-w-6xl mx-auto">
          {/* Left Column - 35% */}
          <div className="lg:w-[35%]">
            <img
              src={pdpBanner}
              alt="Banner"
              className="w-[430px] h-[430px] rounded-lg object-cover"
            />
          </div>

          {/* Right Column - 65% */}
          <div className="lg:w-[65%] flex flex-col gap-6 text-white">
            <h2 className="text-3xl md:text-4xl font-bold pl-[30px]">
              Zeyra Z-M22 Fingerprint <br />
              Meets Wi-fi 6 technology
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 ">
              {icons.map((icon, index) => (
                <div
                  key={index}
                  className="flex items-center  gap-3 p-4 rounded-lg  w-[75%]"
                >
                  <img
                    src={icon.src}
                    alt={icon.text}
                    className="w-[55px] h-[55px] mr-4"
                  />
                  <p className="text-[20px] font-normal text-white/80">
                    {icon.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailBanner;
