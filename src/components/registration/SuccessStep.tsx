import { BadgeCheck, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SuccessStepProps = {
  title?: string;
  /** Plain body copy when `email` is not used. */
  description?: string;
  /** Shown prominently for email-confirmation flows. */
  email?: string;
  titleMaxWidthClassName?: string;
  loginButtonTo?: string;
  loginButtonLabel?: string;
};

const SuccessStep = ({
  title = "Registration complete",
  description = "Your identity has been successfully verified, and your registration is now complete.",
  email,
  titleMaxWidthClassName = "max-w-[28rem]",
  loginButtonTo,
  loginButtonLabel = "Login to your Account",
}: SuccessStepProps) => {
  const loginButtonClassName = cn(
    "h-11 w-full max-w-[320px] rounded-xl bg-[#3b1550] px-6",
    "font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-none text-white",
    "hover:bg-[#331147] sm:min-w-[280px] sm:w-auto",
  );

  return (
    <div className="mx-auto w-full max-w-[min(100%,560px)] px-3 sm:px-4">
      <article
        className={cn(
          "rounded-2xl border border-[#e8e8ed] bg-white px-6 py-8 text-center",
          "shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:px-10 sm:py-10",
        )}
      >
        <div className="mx-auto mb-6 flex justify-center sm:mb-7">
          <span
            className="relative inline-flex h-16 w-16 items-center justify-center sm:h-[72px] sm:w-[72px]"
            aria-hidden
          >
            <BadgeCheck className="h-full w-full fill-[#008069] text-[#008069]" strokeWidth={0} />
            <Check className="absolute size-8 text-white sm:size-9" strokeWidth={3} />
          </span>
        </div>

        <h2
          className={cn(
            "mx-auto font-['Helvetica',Arial,sans-serif] text-[clamp(1.25rem,4vw,1.5rem)] font-bold leading-snug tracking-tight text-[#111111] sm:text-2xl sm:leading-tight",
            titleMaxWidthClassName,
          )}
        >
          {title}
        </h2>

        <div className="mx-auto mt-5 max-w-[26rem] space-y-3 sm:mt-6">
          {email ? (
            <>
              <p className="font-['Helvetica',Arial,sans-serif] text-[15px] font-normal leading-relaxed text-[#4a4a52] sm:text-[16px] sm:leading-7">
                We sent a confirmation link to
              </p>
              <p className="break-all font-['Helvetica',Arial,sans-serif] text-[15px] font-semibold leading-snug text-[#3b1550] sm:text-[16px]">
                {email}
              </p>
              <p className="font-['Helvetica',Arial,sans-serif] text-[15px] font-normal leading-relaxed text-[#4a4a52] sm:text-[16px] sm:leading-7">
                Open that email and click the link to activate your account, then sign in.
              </p>
              <p className="font-['Helvetica',Arial,sans-serif] text-[13px] font-normal leading-relaxed text-[#707076] sm:text-[14px]">
                Check your spam folder if you do not see the message within a few minutes.
              </p>
            </>
          ) : (
            <p className="whitespace-pre-line font-['Helvetica',Arial,sans-serif] text-[15px] font-normal leading-relaxed text-[#4a4a52] sm:text-[16px] sm:leading-7">
              {description}
            </p>
          )}
        </div>

        <div className="mt-8 flex justify-center sm:mt-9">
          {loginButtonTo ? (
            <Button asChild className={loginButtonClassName}>
              <Link to={loginButtonTo}>{loginButtonLabel}</Link>
            </Button>
          ) : (
            <Button type="button" className={loginButtonClassName}>
              {loginButtonLabel}
            </Button>
          )}
        </div>
      </article>
    </div>
  );
};

export default SuccessStep;
