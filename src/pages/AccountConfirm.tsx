import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useConfirmAccount } from "@/hooks/useConfirmAccount";

const AccountConfirm = () => {
  const [searchParams] = useSearchParams();
  const confirmMutation = useConfirmAccount();
  const [localError, setLocalError] = useState<string | null>(null);
  const hasSubmitted = useRef(false);

  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  useEffect(() => {
    if (hasSubmitted.current) {
      return;
    }
    if (!email || !token) {
      setLocalError("This link is missing email or token. Open the link from your confirmation email.");
      return;
    }
    hasSubmitted.current = true;
    confirmMutation.mutate(
      { email, token },
      {
        onError: (err) => {
          setLocalError(err instanceof Error ? err.message : "Confirmation failed");
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit once for URL params
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-4 py-10 pb-20 text-center font-['Helvetica',Arial,sans-serif] sm:pb-24">
      {confirmMutation.isPending && !localError && (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#3B1550]" />
          <p className="text-[14px] text-[#444]">Confirming your account…</p>
        </div>
      )}

      {confirmMutation.isSuccess && !localError && (
        <div className="max-w-md">
          <h1 className="text-[22px] font-bold text-[#111]">Account confirmed</h1>
          <p className="mt-2 text-[14px] text-[#555]">You can sign in with your email and password.</p>
          <Link
            to="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#3B1550] px-6 text-[14px] font-semibold text-white hover:bg-[#2f1042]"
          >
            Sign in
          </Link>
        </div>
      )}

      {(localError || (confirmMutation.isError && !confirmMutation.isPending)) && (
        <div className="max-w-md">
          <h1 className="text-[22px] font-bold text-[#111]">Could not confirm</h1>
          <p className="mt-2 text-[14px] text-red-700">{localError || "Something went wrong."}</p>
          <Link to="/" className="mt-6 inline-block text-[14px] font-semibold text-[#3B1550] underline">
            Back to sign in
          </Link>
        </div>
      )}
    </div>
  );
};

export default AccountConfirm;
