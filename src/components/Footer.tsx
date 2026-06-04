
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import appMockup from "@/assets/search-result.png";
import ecomm from "@/assets/ecomm.png";
import logo from "@/assets/footer-logo.png";
import ArrowUpRight from "@/assets/ArrowUpRight.svg";
import fbIcon from "@/assets/fb-icon.svg";
import instaIcon from "@/assets/insta.svg";
import youtubeIcon from "@/assets/youtube.svg";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer>
      <div className="m-2 mb-0 overflow-hidden rounded-[22px] bg-[#ebe8ee] sm:m-4 sm:rounded-[48px]">
        <div className="app-promotional-banner rounded-b-lg sm:rounded-b-xl">
          <div className="section-container">
            <div className="mb-8 grid items-center gap-8 pt-8 sm:mb-12 sm:pt-10 md:gap-12 lg:grid-cols-2">
              <div className="space-y-4 md:space-y-5">
                <h2 className="footer-section-title text-[#3a1551] leading-tight">
                  Discover the Power<br />
                  of Our Mobile App
                </h2>
                <p className="footer-section-description">
                  Access all features anytime, anywhere with a seamless mobile experience.
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href="#"
                    className="flex items-center footer-section-button-container"
                  >
                    <svg viewBox="0 0 24 24" className="footer-section-button-icon" fill="url(#iconGradient)">
                      <defs>
                        <linearGradient
                          id="iconGradient"
                          x1="0%"
                          y1="0%"
                          x2="100%"
                          y2="100%"
                        >
                          <stop offset="14.58%" stopColor="#3B1550" />
                          <stop offset="85.05%" stopColor="#7921A9" />
                        </linearGradient>
                      </defs>
                      <path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z" />
                    </svg>
                    <div className="text-left">
                      <p className="footer-section-button-text">Get it on</p>
                      <p className="footer-section-button-text-small">Google Play</p>
                    </div>
                  </a>

                  <a
                    href="#"
                    className="flex items-center footer-section-button-container"
                  >
                    <svg viewBox="0 0 24 24" className="footer-section-button-icon" fill="url(#iconGradient)">
                      <defs>
                        <linearGradient
                          id="iconGradient"
                          x1="0%"
                          y1="0%"
                          x2="100%"
                          y2="100%"
                        >
                          <stop offset="14.58%" stopColor="#3B1550" />
                          <stop offset="85.05%" stopColor="#7921A9" />
                        </linearGradient>
                      </defs>
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
                    </svg>
                    <div className="text-left">
                      <p className="footer-section-button-text">Download on the</p>
                      <p className="footer-section-button-text-small">App Store</p>
                    </div>
                  </a>
                </div>
              </div>

              <div className="footer-app-image-container relative flex h-[260px] items-end justify-center sm:h-[320px] lg:h-[420px] lg:justify-end">

                {/* Back Image */}
                <img
                  src={appMockup}
                  alt="Zeyra Mobile App"
                  className="footer-app-front-image absolute bottom-0 right-14 top-[45px] z-0 max-h-[200px] object-contain sm:right-20 sm:top-[58px] sm:max-h-[280px] md:max-h-[330px] lg:right-24 lg:top-[65px] lg:max-h-[642px]"
                />

                {/* Front Image */}
                <img
                  src={ecomm}
                  alt="Zeyra Mobile App"
                  className="footer-app-front-image absolute bottom-0 right-0 top-[-4px] z-10 max-h-[220px] object-contain sm:max-h-[300px] md:max-h-[360px] lg:max-h-[642px]"
                />

              </div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#3b1550] to-[#2f1255] footer-section-bottom-container">
          <div className="section-container">
            <div className="grid grid-cols-1 gap-7 md:grid-cols-5 md:gap-8 lg:gap-12 xl:gap-16">
              <div className="md:col-span-2">
                <div>
                  <p className="text-white footer-section-bottom-container-title">Stay updated with Zeyra products</p>
                  <div className="mt-[10px] flex flex-col gap-2 sm:flex-row sm:gap-0">
                    <Input
                      placeholder="Email address"
                      className="bg-white/10 text-white placeholder:text-white/50 flex-1 rounded-lg footer-section-bottom-container-input"
                    />
                    <Button size="icon" className="h-[50px] w-full shrink-0 rounded-lg bg-white text-[#3a1551] hover:bg-white/90 sm:h-[56px] sm:w-[72px]">
                      <img src={ArrowUpRight} alt="Arrow Up Right" className="w-[24px] h-[24px]" />
                    </Button>
                  </div>
                </div>
                <div className="mt-[20px] flex flex-wrap items-center gap-4 sm:gap-6">
                  <a href="#" className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors">
                    <img src={fbIcon} alt="Facebook" className="w-[24px] h-[24px]" />
                    <span className="social-link">Facebook</span>
                  </a>
                  <a href="#" className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors">
                    <img src={instaIcon} alt="Instagram" className="w-[24px] h-[24px]" />
                    <span className="social-link">Instagram</span>
                  </a>
                  <a href="#" className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition-colors">
                    <img src={youtubeIcon} alt="Youtube" className="w-[24px] h-[24px]" />
                    <span className="social-link">Youtube</span>
                  </a>
                </div>
              </div>

              <div className="md:border-l md:border-l-[#FFFFFF33] md:pl-6 lg:pl-8">
                <ul className="space-y-3">
                  <li>
                    <a href="#" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      Smart Locks
                    </a>
                  </li>
                  <li>
                    <a href="#" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      Laptops
                    </a>
                  </li>
                  <li>
                    <a href="#" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      POS
                    </a>
                  </li>
                </ul>
              </div>

              <div className="md:border-l md:border-l-[#FFFFFF33] md:pl-6 lg:pl-8">
                <ul className="space-y-3">
                  <li>
                    <Link to="/contact-us" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <a href="#" className="footer-link about-footer-link text-sm text-white/80 hover:text-white transition-colors ">
                      About Us
                    </a>
                  </li>
                  <li>
                    <Link to="/faq" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      FAQ
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="md:border-l md:border-l-[#FFFFFF33] md:pl-6 lg:pl-8">
                <ul className="space-y-3">
                  <li>
                    <a href="mailto:support@zeyra.com" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      support@zeyra.com
                    </a>
                  </li>
                  <li>
                    <a href="mailto:info@zeyra.com" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      info@zeyra.com
                    </a>
                  </li>
                  <li>
                    <a href="tel:0001231234" className="footer-link text-sm text-white/80 hover:text-white transition-colors">
                      (000)-123-1234
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="section-container footer-logo-container mt-10 sm:mt-16 lg:mt-[120px]">
            {/* <h2 className="text-[15vw] md:text-[12vw] lg:text-[10vw] xl:text-[8vw] font-bold tracking-[0.15em] text-white text-center leading-none select-none">
              ZEYRA
            </h2> */}
            <img src={logo} alt="ZEYRA" className="footer-logo-icon" />
          </div>
        </div>
      </div>

      <div className="bg-white">
        <div className="section-container py-5 sm:py-[30px]">
          <div className="flex flex-col items-center justify-between gap-3 text-xs text-gray-600 md:flex-row">
            <p className="copyright-text text-center md:text-left">
              Copyright © 2026 - All Rights Reserved. | Developed by <span>HelixBeat</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 md:justify-end">
              <a href="#" className="hover:text-gray-900 transition-colors footer-bottom-link">Terms & Conditions</a>
              <span className="text-[#111]">|</span>
              <a href="#" className="hover:text-gray-900 transition-colors footer-bottom-link">Privacy Policy</a>
              <span className="text-[#111]">|</span>
              <a href="#" className="hover:text-gray-900 transition-colors footer-bottom-link">Sitemap</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
