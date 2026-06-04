import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import LoginModal from "@/components/auth/LoginModal";
import { normalizeReturnUrl } from "@/utils/authPaths";

type OpenLoginOptions = {
  returnUrl?: string;
  /** Show "Continue as guest" (e.g. checkout without account). */
  allowGuest?: boolean;
  onGuestContinue?: () => void;
};

type AuthModalContextValue = {
  isOpen: boolean;
  returnUrl: string | null;
  allowGuest: boolean;
  openLogin: (options?: OpenLoginOptions) => void;
  closeLogin: () => void;
  continueAsGuest: () => void;
};

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);
  const [allowGuest, setAllowGuest] = useState(false);
  const onGuestContinueRef = useRef<(() => void) | null>(null);

  const openLogin = useCallback((options?: OpenLoginOptions) => {
    setReturnUrl(options?.returnUrl ? normalizeReturnUrl(options.returnUrl) : null);
    setAllowGuest(Boolean(options?.allowGuest));
    onGuestContinueRef.current = options?.onGuestContinue ?? null;
    setIsOpen(true);
  }, []);

  const closeLogin = useCallback(() => {
    setIsOpen(false);
    setReturnUrl(null);
    setAllowGuest(false);
    onGuestContinueRef.current = null;
  }, []);

  const continueAsGuest = useCallback(() => {
    onGuestContinueRef.current?.();
    setIsOpen(false);
    setReturnUrl(null);
    setAllowGuest(false);
    onGuestContinueRef.current = null;
  }, []);

  const value = useMemo(
    () => ({ isOpen, returnUrl, allowGuest, openLogin, closeLogin, continueAsGuest }),
    [isOpen, returnUrl, allowGuest, openLogin, closeLogin, continueAsGuest],
  );

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      <LoginModal
        isOpen={isOpen}
        returnUrl={returnUrl}
        allowGuest={allowGuest}
        onContinueAsGuest={continueAsGuest}
        onClose={closeLogin}
        onForgotPassword={() => {
          closeLogin();
          navigate("/forgot-password");
        }}
        onSignUp={() => {
          closeLogin();
          navigate("/signup");
        }}
      />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal(): AuthModalContextValue {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error("useAuthModal must be used within AuthModalProvider");
  }
  return ctx;
}
