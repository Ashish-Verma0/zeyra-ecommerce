import { FormEvent, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { LoginMutationError, useLogin } from "@/hooks/useLogin";
import zeyraLogo from "@/assets/logo.svg";

import { normalizeReturnUrl } from "@/utils/authPaths";

const Login = () => {
  const [searchParams] = useSearchParams();
  const returnUrl = useMemo(
    () => normalizeReturnUrl(searchParams.get("returnUrl")),
    [searchParams],
  );

  const loginMutation = useLogin({ redirectTo: returnUrl });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      return;
    }
    loginMutation.mutate({
      email: email.trim(),
      password,
      rememberMe,
    });
  };

  const err = loginMutation.error;
  const errorMessage =
    err instanceof Error ? err.message : "Unable to login. Please try again.";
  const isAwaitingEmailConfirm =
    err instanceof LoginMutationError && err.code === "ACCOUNT_NOT_CONFIRMED";

  return (
    <div className="min-h-screen w-full bg-[#fafafa] font-['Helvetica',Arial,sans-serif] text-[#111]">
      <header className="border-b border-[#E7E7E7] bg-white">
        <div className="mx-auto flex max-w-[1920px] items-center justify-between px-4 py-4 md:px-6">
          <Link to="/" className="inline-flex h-6 w-[120px] shrink-0 items-center sm:w-[160px]" aria-label="ZEYRA home">
            <img src={zeyraLogo} alt="ZEYRA" width={160} height={24} className="h-5 w-auto object-contain sm:h-6" />
          </Link>
          <Link to="/signup" className="text-[14px] font-bold text-[#3B1550] underline">
            Create account
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[440px] flex-col px-4 py-10">
        <h1 className="text-[28px] font-bold leading-tight">Sign in</h1>
        <p className="mt-1 text-[14px] text-[#606060]">Use your Saleor storefront account email and password.</p>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="h-[44px] w-full rounded-[10px] border border-[#DFE1E6] bg-white px-3 text-[13px] outline-none focus:border-[#3B1550]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Password</span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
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

          <div className="flex items-center justify-between text-[12px]">
            <label className="inline-flex items-center gap-1.5 text-[#3D3D3D]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#CFCFCF]"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-semibold text-[#3B1550] underline">
              Forgot password?
            </Link>
          </div>

          {loginMutation.isError && (
            <div
              className={
                isAwaitingEmailConfirm
                  ? "flex items-start gap-1.5 rounded-md bg-amber-50 px-2.5 py-2 text-[12px] text-amber-900"
                  : "flex items-start gap-1.5 rounded-md bg-red-50 px-2.5 py-2 text-[12px] text-red-700"
              }
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="space-y-1">
                <span className="block">{errorMessage}</span>
                {isAwaitingEmailConfirm && (
                  <span className="block text-[11px] opacity-90">
                    Check your spam or promotions folder too. After opening the link, you may see the
                    &quot;Account confirmed&quot; page — then try signing in here again.
                  </span>
                )}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="h-[44px] w-full rounded-[10px] bg-[#3B1550] text-[14px] font-semibold text-white transition hover:bg-[#2f1042] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loginMutation.isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </main>
    </div>
  );
};

export default Login;
