import { useSyncExternalStore } from "react";
import { subscribeAuth, tokenService } from "@/utils/tokenService";

/** Re-renders when access tokens are set or cleared (login / logout). */
export const useAuthSession = (): boolean =>
  useSyncExternalStore(
    subscribeAuth,
    () => tokenService.isAuthenticated(),
    () => false,
  );
