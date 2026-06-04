import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, Eye, EyeOff, Smartphone, X } from "lucide-react";
import { LoginMutationError, useLogin } from "@/hooks/useLogin";
import googleIcon from "@/assets/google-home-icon.svg";

type LoginModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onForgotPassword: () => void;
  onSignUp: () => void;
  /** After login, navigate here (e.g. protected route user tried to open). */
  returnUrl?: string | null;
  allowGuest?: boolean;
  onContinueAsGuest?: () => void;
};

const REMEMBERED_LOGIN_EMAIL_KEY = "rememberedLoginEmail";

const LoginModal = ({
  isOpen,
  onClose,
  onForgotPassword,
  onSignUp,
  returnUrl,
  allowGuest = false,
  onContinueAsGuest,
}: LoginModalProps) => {
  const navigate = useNavigate();
  const loginMutation = useLogin({ skipNavigation: true });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const rememberedEmail = localStorage.getItem(REMEMBERED_LOGIN_EMAIL_KEY) || "";
    setEmail(rememberedEmail);
    setRememberMe(Boolean(rememberedEmail));
    setPassword("");
    setShowPassword(false);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    setShowPassword(false);
    onClose();
  };

  const handleLoginSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      return;
    }

    loginMutation.mutate(
      { email: email.trim(), password, rememberMe },
      {
        onSuccess: () => {
          if (rememberMe) {
            localStorage.setItem(REMEMBERED_LOGIN_EMAIL_KEY, email.trim());
          } else {
            localStorage.removeItem(REMEMBERED_LOGIN_EMAIL_KEY);
          }
          const target = returnUrl?.trim() || null;
          handleClose();
          setEmail("");
          setPassword("");
          setRememberMe(false);
          if (target) {
            navigate(target, { replace: true });
          }
        },
      },
    );
  };

  const err = loginMutation.error;
  const errorMessage =
    err instanceof Error ? err.message : "Unable to login. Please try again.";
  const isAwaitingEmailConfirm =
    err instanceof LoginMutationError && err.code === "ACCOUNT_NOT_CONFIRMED";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-[2px]">
      <div className="relative w-full max-w-[520px] rounded-[22px] bg-white px-6 pb-6 pt-5 shadow-[0_16px_50px_rgba(0,0,0,0.35)]">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close login popup"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111111]"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="text-[32px] font-bold leading-tight text-[#111111]">Welcome to Zeyra</h2>
        <p className="mt-1 text-[14px] text-[#606060]">Please enter your details to sign in.</p>

        <form className="mt-6" onSubmit={handleLoginSubmit}>
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#111111]">Email</span>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="james123@helixbeat.com"
                  className="h-[44px] w-full rounded-[10px] border border-[#DFE1E6] bg-white px-3 pr-9 text-[13px] text-[#111111] outline-none focus:border-[#3B1550]"
                />
                <Smartphone className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#111111]" />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#111111]">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="************"
                  className="h-[44px] w-full rounded-[10px] border border-[#DFE1E6] bg-white px-3 pr-9 text-[13px] text-[#111111] outline-none focus:border-[#3B1550]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111111]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
          </div>

          <div className="mt-3 flex items-center justify-between text-[12px]">
            <label className="inline-flex items-center gap-1.5 text-[#3D3D3D]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#CFCFCF]"
              />
              Remember me
            </label>
            <button type="button" onClick={onForgotPassword} className="font-semibold text-[#3B1550] underline">
              Forgot password?
            </button>
          </div>

          {loginMutation.error && (
            <div
              className={
                isAwaitingEmailConfirm
                  ? "mt-2 flex items-start gap-1.5 rounded-md bg-amber-50 px-2.5 py-2 text-[12px] text-amber-900"
                  : "mt-2 flex items-start gap-1.5 rounded-md bg-red-50 px-2.5 py-2 text-[12px] text-red-700"
              }
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="space-y-1">
                <span className="block">{errorMessage}</span>
                {/* {isAwaitingEmailConfirm && (
                  <span className="block text-[11px] opacity-90">
                   
                  </span>
                )} */}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="mt-4 h-[40px] w-full rounded-[10px] bg-[#3B1550] text-[14px] font-semibold text-white transition hover:bg-[#2f1042] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loginMutation.isPending ? "Logging in..." : "Login"}
          </button>

          {allowGuest && (
            <>
              <div className="my-4 flex items-center gap-2 text-[#5B5B5B]">
                <div className="h-px flex-1 bg-[#E5E7EB]" />
                <span className="text-[12px] font-semibold">or</span>
                <div className="h-px flex-1 bg-[#E5E7EB]" />
              </div>
              <button
                type="button"
                onClick={() => onContinueAsGuest?.()}
                className="h-[40px] w-full rounded-[10px] border border-[#3B1550] bg-white text-[14px] font-semibold text-[#3B1550] transition hover:bg-[#F8F5FA]"
              >
                Continue as guest
              </button>
              <p className="mt-2 text-center text-[11px] text-[#606060]">
                Checkout without an account. Order updates will be sent to your email.
              </p>
            </>
          )}

          <p className="mt-3 text-center text-[11px] leading-relaxed text-[#606060]">
            By submitting, I&apos;m agreeing to <button type="button" className="underline">T&amp;C</button> &amp;{" "}
            <button type="button" className="underline">Privacy policy</button>
          </p>

          <div className="my-4 flex items-center gap-2 text-[#5B5B5B]">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <span className="text-[12px] font-semibold">or login with</span>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button type="button" className="flex h-8 items-center justify-center rounded-md border border-[#DBDEE5] bg-white">
              <img src={googleIcon} alt="Google" className="h-4 w-4" />
            </button>
            <button type="button" className="flex h-8 items-center justify-center rounded-md border border-[#2A6FD6] bg-[#2A76E6] text-[15px] font-bold text-white">
              f
            </button>
            <button type="button" className="flex h-8 items-center justify-center rounded-md border border-[#111111] bg-[#111111] text-[14px] font-semibold text-white">
              Apple
            </button>
          </div>

          <p className="mt-3 text-center text-[12px] text-[#3D3D3D]">
            Don&apos;t have an account yet?{" "}
            <button type="button" className="font-semibold text-[#111111]" onClick={onSignUp}>
              Sign Up
            </button>
          </p>
        </form>
      </div>
    </div>
  );
};

export default LoginModal;
