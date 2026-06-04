import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import zeyraLogo from "@/assets/zeyra-logo-white.svg";
import RegistrationStepper from "./RegistrationStepper";
// import LoginTopSheet from "./LoginTopSheet";
import { Step } from "./types";

type RegistrationLayoutProps = {
  step: Step;
  children: ReactNode;
};

const RegistrationLayout = ({ step, children }: RegistrationLayoutProps) => {
  const accountActions = (
    <div
      className="flex min-h-[14px] w-full max-w-[215px] shrink-0 flex-wrap items-center justify-end gap-x-[5px] gap-y-1 opacity-100 sm:max-w-none md:w-[215px] md:flex-nowrap md:justify-end"
      aria-label="Account actions"
    >
      <span className="max-w-[163px] flex-1 text-right font-['Helvetica',Arial,sans-serif] text-[12px] font-normal leading-snug tracking-normal text-[#111111] opacity-100 sm:text-[14px] sm:leading-[14px] md:max-w-[163px] md:flex-none md:text-center">
        Already have an account?
      </span>
      <Link
        to="/"
        className="h-4 min-w-[47px] shrink-0 cursor-pointer border-0 bg-transparent p-0 font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-4 text-[#3B1550] underline decoration-solid underline-offset-0 transition-none"
      >
        Sign In
      </Link>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full max-w-[100vw] flex-col overflow-x-hidden bg-white font-['Helvetica',Arial,sans-serif] text-[#1f1f1f]">
      <header className="w-full border-b border-[#E7E7E7] bg-white opacity-100">
        <div className="mx-auto flex w-full max-w-[1920px] flex-col gap-3 px-4 py-4 md:h-[72px] md:flex-row md:items-center md:justify-between md:gap-0 md:px-6 md:py-0">
          <div className="flex w-full items-center justify-between md:w-auto md:justify-start">
            <Link to="/" className="inline-flex h-6 w-[120px] shrink-0 items-center sm:w-[160px]" aria-label="ZEYRA home">
              <img src={zeyraLogo} alt="ZEYRA" width={160} height={24} className="h-5 w-auto object-contain sm:h-6 sm:w-[160px]" />
            </Link>
            <div className="md:hidden">{accountActions}</div>
          </div>
          <div className="flex min-w-0 w-full flex-1 justify-center overflow-x-auto [-webkit-overflow-scrolling:touch] [scrollbar-width:none] md:px-4 [&::-webkit-scrollbar]:hidden">
            <RegistrationStepper step={step} inHeader />
          </div>
          <div className="hidden shrink-0 md:flex md:justify-end">{accountActions}</div>
        </div>
      </header>

      {/* <LoginTopSheet open={loginOpen} onOpenChange={setLoginOpen} /> */}

      <main
        className={cn(
          "flex w-full flex-col items-center px-4 pt-4 sm:px-5 sm:pt-6 md:px-6",
          step === 4
            ? "flex-1 justify-start pb-10 pt-8 sm:pb-14 sm:pt-10"
            : "min-h-[calc(100vh-8rem)] pb-8 sm:min-h-[calc(100vh-114px)]",
        )}
      >
        {children}
      </main>

      <footer className="w-full border-t border-[#E7E7E7] opacity-100">
        <div className="mx-auto box-border flex w-full max-w-[1120px] flex-col items-center justify-center gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:px-5 md:min-h-[54px] md:px-6 md:py-5">
          <p className="text-center text-[12px] font-normal leading-snug text-[#111111] sm:text-left sm:text-[14px] sm:leading-[14px] font-['Helvetica',Arial,sans-serif]">
            Copyright © 2025 - All Rights Reserved
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:justify-end">
            <button
              type="button"
              className="border-0 bg-transparent p-0 text-[12px] font-normal leading-snug text-[#111111] sm:text-[14px] sm:leading-[14px] font-['Helvetica',Arial,sans-serif]"
            >
              Terms &amp; Conditions
            </button>

            <span className="text-[12px] leading-snug text-[#111111] sm:text-[14px] sm:leading-[14px]">|</span>

            <button
              type="button"
              className="border-0 bg-transparent p-0 text-[12px] font-normal leading-snug text-[#111111] sm:text-[14px] sm:leading-[14px] font-['Helvetica',Arial,sans-serif]"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default RegistrationLayout;

