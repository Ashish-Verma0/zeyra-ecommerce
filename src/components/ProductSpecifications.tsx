import { useState } from "react";
import { Plus, X } from "lucide-react";
import ExclusiveBenefits from "./ExclusiveBenefits";
import PdpArrow from "../assets/pdp-arrow.svg";
import type { ProductSpecSection } from "@/utils/productDetailSections";

type ProductSpecificationsProps = {
  title: string;
  sections: ProductSpecSection[];
};

export default function ProductSpecifications({
  title,
  sections,
}: ProductSpecificationsProps) {

  const [expandedSpecs, setExpandedSpecs] = useState({});

  const toggleSpec = (key) => {
    setExpandedSpecs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <main className="lg:py-6 md:py-8">
        <h1 className="text-[42px] font-bold pt-0 lg:pt-4 pb-4 text-center lg:text-left">{title}</h1>
      <div className="flex flex-col md:flex-row gap-4">
        {/* Left Column */}
        <div className="flex-1 mr-4">
          

          {sections.map((section) => (
            <div
              key={section.key}
              className="bg-card  rounded-xl overflow-hidden mb-4"
            >
              <button
                onClick={() => toggleSpec(section.key)}
                className="w-full flex items-center justify-between p-4  transition-colors border-b border-[#E7E7E7]"
              >
                <h2 className="text-xl font-bold text-foreground">
                  {section.heading}
                </h2>
                {expandedSpecs[section.key] ? (
                  <X className="w-5 h-5 text-muted-foreground" />
                ) : (
                  <Plus className="w-5 h-5 text-muted-foreground" />
                )}
              </button>

              {expandedSpecs[section.key] && (
                <div className="px-4 pb-4 border-t border-border">
                  {section.contentType === "list" ? (
                    <ul className="space-y-3 pt-4">
                      {section.items.map((item, idx) => (
                       <li key={idx} className="flex items-center gap-2">
      <img src={PdpArrow } alt="bullet" className="w-4 h-4 flex-shrink-0" />
      <span className="text-[18px] text-muted-foreground">{item}</span>
    </li>
                      ))}
                    </ul>
                  ) : section.isHtml && section.content ? (
                    <div
                      className="text-muted-foreground pt-4 text-[18px] prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: section.content }}
                    />
                  ) : (
                    <p className="text-muted-foreground pt-4 text-[18px]">
                      {section.content}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right Column */}
        <div className="flex-1 ">
          <ExclusiveBenefits />
        </div>
      </div>
    </main>
  );
}