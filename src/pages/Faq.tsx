import { useMemo } from "react";
import { Plus, X } from "lucide-react";
import Header from "@/components/Header";
import FeaturesSection from "@/components/FeaturesSection";
import Footer from "@/components/Footer";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type FaqItem = {
  id: string;
  question: string;
  answer?: string;
};

type FaqSection = {
  title: string;
  items: FaqItem[];
};

const faqSections: FaqSection[] = [
  {
    title: "General Questions",
    items: [
      { id: "what-is-zeyra", question: "What is Zeyra?" },
      {
        id: "products-available",
        question: "What types of products are available on Zeyra?",
        answer:
          "Zeyra offers products such as smart door locks, laptops, POS machines, and related accessories for homes and businesses.",
      },
      { id: "zeyra-genuine", question: "Are the products on Zeyra genuine?" },
      { id: "product-warranty", question: "Do the products come with a warranty?" },
      { id: "how-to-contact", question: "How can I contact Zeyra customer support?" },
    ],
  },
  {
    title: "Registration",
    items: [
      { id: "account-needed", question: "Do I need an account to place an order on Zeyra?" },
      { id: "create-account", question: "How can I create an account on Zeyra?" },
      { id: "registration-free", question: "Is registration free?" },
      { id: "forgot-password", question: "I forgot my password. How can I reset it?" },
    ],
  },
  {
    title: "Orders",
    items: [
      { id: "place-order", question: "How do I place an order on Zeyra?" },
      { id: "track-order", question: "How can I track my order status?" },
      { id: "change-order", question: "Can I cancel my order after placing it?" },
      { id: "delivery-time", question: "How long does delivery take?" },
      { id: "modify-order", question: "Can I modify my order after placing it?" },
    ],
  },
  {
    title: "Shipping & Delivery",
    items: [
      { id: "ship-across-india", question: "Do you deliver across India?" },
      { id: "track-shipment", question: "How can I track my shipment?" },
      { id: "shipping-fees", question: "Is shipping free?" },
    ],
  },
];

const Faq = () => {
  const defaultOpenValues = useMemo(() => ["products-available"], []);

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-[#111111] py-1.5 text-center text-[11px] text-white sm:text-[12px]">
        Sale Final Weekend Plus 10% off | Code: WINTER10
      </div>

      <div className="border-b border-[#E7E7E7] bg-white">
        <Header variant="solid" />
      </div>

      <main className="section-container pb-12 pt-10 sm:pb-16 sm:pt-12">
        <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
          <section className="max-w-[360px]">
            <h1 className="text-[50px] font-bold leading-[1.02] text-[#111111]">FAQs</h1>
            <p className="mt-3 text-[14px] leading-relaxed text-[#606060]">
              We&apos;d love to hear from you. Our team is here to help.
              {/* <br /> */}
              Let your customers get in touch with you by filling out the email form .
            </p>

            <div className="mt-8 space-y-8">
              <div>
                <h6 className="text-[30px] font-bold leading-tight text-[#111111]">For Customer Care</h6>
                <p className="mt-2 text-[14px] leading-relaxed text-[#606060]">
                  Our friendly team is here to help.
                  <br />
                  support@zeyra.com and info@zeyra.com
                </p>
              </div>

              <div>
                <h6 className="text-[30px] font-bold leading-tight text-[#111111]">Call Us</h6>
                <p className="mt-2 text-[14px] leading-relaxed text-[#606060]">
                  Mon-Fri from 10am to 6pm
                  <br />
                  (000)-123-1234, (000)-123-3696
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[6px] border border-[#E5E7EB] bg-white">
            <Accordion type="multiple" defaultValue={defaultOpenValues} className="w-full">
              {faqSections.map((section) => (
                <div key={section.title}>
                  <div className="px-4 pb-2 pt-3 text-[11px] font-semibold text-[#7B6D88]">
                    {section.title}
                  </div>
                  {section.items.map((item) => (
                    <AccordionItem key={item.id} value={item.id} className="border-b border-[#E9E9EE] px-4">
                      <AccordionTrigger className="py-3 text-left text-[14px] font-semibold leading-[1.35] text-[#111111] hover:no-underline [&>svg]:hidden [&[data-state=open]_.icon-close]:block [&[data-state=open]_.icon-plus]:hidden">
                        <span className="pr-3">{item.question}</span>
                        <span className="ml-3 shrink-0 text-[#111111]">
                          <Plus className="icon-plus h-[14px] w-[14px]" strokeWidth={2.2} />
                          <X className="icon-close hidden h-[14px] w-[14px]" strokeWidth={2.2} />
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="pb-3 pr-6 text-[12px] leading-relaxed text-[#606060]">
                        {item.answer ?? "Please contact our support team for detailed guidance on this question."}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </div>
              ))}
            </Accordion>
          </section>
        </div>
      </main>

      <FeaturesSection />
      <Footer />
    </div>
  );
};

export default Faq;
