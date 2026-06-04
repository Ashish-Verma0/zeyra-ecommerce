import { FormEvent } from "react";
import { ChevronDown } from "lucide-react";
import Header from "@/components/Header";
import FeaturesSection from "@/components/FeaturesSection";
import Footer from "@/components/Footer";

const ContactUs = () => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#111111] py-1.5 text-center text-[11px] text-white sm:text-[12px]">
        Sale Final Weekend Plus 10% off | Code: WINTER10
      </div>

      <div className="bg-white border-b border-[#E7E7E7]">
        <Header variant="solid" />
      </div>

      <main className="section-container py-10 sm:py-14 ">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(380px,520px)] lg:gap-14">
          <section className="max-w-[560px]">
            <h1 className="text-[40px] font-bold leading-tight text-[#111111] sm:text-[52px]">Contact Us</h1>
            <p className="mt-4 text-[16px] leading-relaxed text-[#606060]">
              We&apos;d love to hear from you. Our team is here to help.
              <br />
              Let us know how we can assist.
            </p>

            <div className="mt-12 space-y-9">
              <div>
                <h2 className="text-[24px] font-bold leading-tight text-[#111111]">For Customer Care</h2>
                <p className="mt-3 text-[16px] leading-relaxed text-[#606060]">
                  Our friendly team is here to help.
                  <br />
                  support@zeyra.com and info@zeyra.com
                </p>
              </div>

              <div>
                <h2 className="text-[24px] font-bold leading-tight text-[#111111]">Call Us</h2>
                <p className="mt-3 text-[16px] leading-relaxed text-[#606060]">
                  Mon-Fri from 10am to 6pm
                  <br />
                  (000)-123-1234, (000)-123-9886
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[20px] border border-[#D6D6DA] bg-white p-5 sm:p-6">
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">First Name</span>
                  <input
                    type="text"
                    placeholder="Eg: james"
                    className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-[14px] text-[#111111] outline-none transition focus:border-[#3B1550]"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">Last Name</span>
                  <input
                    type="text"
                    placeholder="Eg: anderson"
                    className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-[14px] text-[#111111] outline-none transition focus:border-[#3B1550]"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">Email</span>
                  <input
                    type="email"
                    placeholder="Eg: james123@login.com"
                    className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-[14px] text-[#111111] outline-none transition focus:border-[#3B1550]"
                  />
                </label>
                <div className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">Mobile</span>
                  <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
                    <div className="relative">
                      <select
                        defaultValue="+1"
                        className="h-11 w-full appearance-none rounded-[12px] border border-[#E5E7EB] bg-white px-3 pr-8 text-[14px] text-[#111111] outline-none transition focus:border-[#3B1550]"
                      >
                        <option value="+1">+1</option>
                        <option value="+44">+44</option>
                        <option value="+91">+91</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#191532]" />
                    </div>
                    <input
                      type="tel"
                      placeholder="Eg: (000)-000-0000"
                      className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-[14px] text-[#111111] outline-none transition focus:border-[#3B1550]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">Country</span>
                  <div className="relative">
                    <select
                      defaultValue=""
                      className="h-11 w-full appearance-none rounded-[12px] border border-[#E5E7EB] bg-white px-3 pr-9 text-[14px] text-[#979797] outline-none transition focus:border-[#3B1550]"
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      <option value="india">India</option>
                      <option value="usa">United States</option>
                      <option value="uk">United Kingdom</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#191532]" />
                  </div>
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">State</span>
                  <div className="relative">
                    <select
                      defaultValue=""
                      className="h-11 w-full appearance-none rounded-[12px] border border-[#E5E7EB] bg-white px-3 pr-9 text-[14px] text-[#979797] outline-none transition focus:border-[#3B1550]"
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      <option value="maharashtra">Maharashtra</option>
                      <option value="gujarat">Gujarat</option>
                      <option value="delhi">Delhi</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#191532]" />
                  </div>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">City</span>
                  <div className="relative">
                    <select
                      defaultValue=""
                      className="h-11 w-full appearance-none rounded-[12px] border border-[#E5E7EB] bg-white px-3 pr-9 text-[14px] text-[#979797] outline-none transition focus:border-[#3B1550]"
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      <option value="pune">Pune</option>
                      <option value="mumbai">Mumbai</option>
                      <option value="delhi">Delhi</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#191532]" />
                  </div>
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[14px] font-medium text-[#171717]">PIN</span>
                  <input
                    type="text"
                    placeholder="Eg: 13602"
                    className="h-11 rounded-[12px] border border-[#E5E7EB] bg-white px-3 text-[14px] text-[#111111] outline-none transition focus:border-[#3B1550]"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="mt-2 h-11 w-full rounded-[12px] bg-[#3B1550] text-[15px] font-semibold text-white transition hover:bg-[#311045]"
              >
                Submit
              </button>
            </form>
          </section>
        </div>
      </main>

      <FeaturesSection />
      <Footer />
    </div>
  );
};

export default ContactUs;
