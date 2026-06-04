import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import Header from "@/components/Header";

type MyAccountLayoutProps = {
  title: string;
  sidebar: ReactNode;
  children: ReactNode;
};

/** Matches second mock: full-width white band, inner account UI centered with side margins */
const accountInner = "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8";

const MyAccountLayout = ({ title, sidebar, children }: MyAccountLayoutProps) => {
  return (
    <div className="min-h-screen w-full max-w-[100vw] bg-white font-['Helvetica',Arial,sans-serif] text-[#111111]">
      {/* <div className="relative flex items-center justify-center bg-[#111111] py-2.5 pr-10 text-center text-[11px] font-normal leading-snug text-white sm:text-[12px]">
        <span>Sale Final Weekend Plus 10% off | Code: WINTER10</span>
        <button
          type="button"
          className="absolute right-3 top-1/2 -translate-y-1/2 border-0 bg-transparent p-0 text-[18px] leading-none text-white/80 hover:text-white"
          aria-label="Close banner"
        >
          ×
        </button>
      </div> */}

      <div className="w-full bg-[#2D1347] pb-24 sm:pb-28">
        <Header />

        {/* Title: same horizontal alignment as centered content below */}
        <div className={cn("pb-2 pt-20 sm:pt-24 lg:pb-3 lg:pt-24", accountInner)}>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[36px] sm:leading-[40px]">
            {title}
          </h1>
        </div>
      </div>

      {/* Full-width white band + rounded top; inner grid centered (second screenshot) */}
      <div className="w-full max-w-none -mt-16 pb-10 sm:-mt-20">
        <div className="w-full max-w-none overflow-hidden rounded-t-[20px] border-t border-[#E5E7EB] bg-white sm:rounded-t-[24px]">
          <div className={cn("py-4 sm:py-6 lg:pb-10 lg:pt-6", accountInner)}>
            <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-0 lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)]">
              <div className="w-full min-w-0 border-b border-[#E5E7EB] bg-white lg:border-b-0  lg:pr-2">
                {sidebar}
              </div>
              <div className="w-full min-w-0 max-w-none bg-white pl-0 text-left sm:pl-4 lg:min-h-[520px] lg:pl-8 lg:pr-0">
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="w-full border-t border-[#E7E7E7] bg-white">
        <div
          className={cn(
            "flex flex-col items-stretch justify-between gap-3 py-4 text-left text-[12px] font-normal text-[#707076] sm:flex-row sm:items-center sm:text-[14px]",
            accountInner,
          )}
        >
          <p className="shrink-0">Copyright © 2025 - All Rights Reserved</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:justify-end">
            <button type="button" className="border-0 bg-transparent p-0 text-inherit">
              Terms &amp; Conditions
            </button>
            <span>|</span>
            <button type="button" className="border-0 bg-transparent p-0 text-inherit">
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MyAccountLayout;
