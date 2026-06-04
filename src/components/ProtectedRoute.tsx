import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuthModal } from "@/contexts/AuthModalContext";
import { tokenService } from "@/utils/tokenService";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const location = useLocation();
  const { openLogin } = useAuthModal();
  const isAuthenticated = tokenService.isAuthenticated();

  useEffect(() => {
    if (!isAuthenticated) {
      const returnPath = `${location.pathname}${location.search}`;
      openLogin({ returnUrl: returnPath });
    }
  }, [isAuthenticated, location.pathname, location.search, openLogin]);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
        <p className="text-lg font-semibold text-[#111111]">Sign in required</p>
        <p className="mt-2 max-w-md text-sm text-[#666666]">
          Use the login popup to continue. You will return here after signing in.
        </p>
        <button
          type="button"
          onClick={() =>
            openLogin({ returnUrl: `${location.pathname}${location.search}` })
          }
          className="mt-4 rounded-[10px] bg-[#3B1550] px-5 py-2 text-sm font-semibold text-white"
        >
          Open login
        </button>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
