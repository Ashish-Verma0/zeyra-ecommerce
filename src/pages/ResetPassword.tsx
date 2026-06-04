import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { useSetPasswordFromToken } from "@/hooks/useSetPasswordFromToken";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setPasswordMutation = useSetPasswordFromToken();

  const email = useMemo(() => searchParams.get("email") || "", [searchParams]);
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const missingLink = !email || !token;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (missingLink || !password.trim()) {
      return;
    }
    if (password !== confirmPassword) {
      return;
    }
    setPasswordMutation.mutate(
      { email, token, password, rememberMe },
      {
        onSuccess: () => {
          navigate("/", { replace: true });
        },
      },
    );
  };

  const errorMessage =
    setPasswordMutation.error instanceof Error
      ? setPasswordMutation.error.message
      : "Could not reset password. Try requesting a new link.";

  return (
    <div className="min-h-screen w-full bg-[#fafafa] font-['Helvetica',Arial,sans-serif] text-[#111]">
      <header className="border-b border-[#E7E7E7] bg-white">
        <div className="mx-auto flex max-w-[1920px] items-center px-4 py-4 md:px-6">
          <Link to="/" className="inline-flex h-6 w-[120px] shrink-0 items-center" aria-label="ZEYRA home">
            <span className="text-[18px] font-bold text-[#3B1550]">ZEYRA</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[440px] px-4 py-10">
        <h1 className="text-[28px] font-bold leading-tight">Set new password</h1>
        <p className="mt-1 text-[14px] text-[#606060]">Choose a password for your account.</p>

        {missingLink ? (
          <p className="mt-6 text-[14px] text-red-700">
            This page needs a valid reset link from your email.{" "}
            <Link to="/forgot-password" className="font-semibold underline">
              Request a new link
            </Link>
            .
          </p>
        ) : (
          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Email</span>
              <input
                type="email"
                value={email}
                readOnly
                className="h-[44px] w-full rounded-[10px] border border-[#E7E7E7] bg-[#f4f4f5] px-3 text-[13px] text-[#555]"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">New password</span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  className="h-[44px] w-full rounded-[10px] border border-[#DFE1E6] bg-white px-3 pr-10 text-[13px] outline-none focus:border-[#3B1550]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Confirm password</span>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="h-[44px] w-full rounded-[10px] border border-[#DFE1E6] bg-white px-3 text-[13px] outline-none focus:border-[#3B1550]"
              />
            </label>

            <label className="flex items-center gap-2 text-[12px] text-[#3D3D3D]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#CFCFCF]"
              />
              Keep me signed in on this device
            </label>

            {password && confirmPassword && password !== confirmPassword && (
              <p className="text-[12px] text-red-700">Passwords do not match.</p>
            )}

            {setPasswordMutation.isError && (
              <div className="flex items-start gap-1.5 rounded-md bg-red-50 px-2.5 py-2 text-[12px] text-red-700">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={
                setPasswordMutation.isPending ||
                !password.trim() ||
                password !== confirmPassword
              }
              className="h-[44px] w-full rounded-[10px] bg-[#3B1550] text-[14px] font-semibold text-white transition hover:bg-[#2f1042] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {setPasswordMutation.isPending ? "Saving…" : "Save password and sign in"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};

export default ResetPassword;
