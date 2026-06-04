const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const REMEMBER_ME_KEY = "rememberMe";

let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;

const authListeners = new Set<() => void>();

const notifyAuthChange = () => {
  authListeners.forEach((listener) => listener());
};

export const subscribeAuth = (listener: () => void): (() => void) => {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
};

export const tokenService = {
  getAccessToken: (): string | null => {
    const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === "true";
    if (rememberMe) {
      return localStorage.getItem(ACCESS_TOKEN_KEY);
    }
    if (inMemoryAccessToken) {
      return inMemoryAccessToken;
    }
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  },

  getRefreshToken: (): string | null => {
    const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === "true";
    if (rememberMe) {
      return localStorage.getItem(REFRESH_TOKEN_KEY);
    }
    if (inMemoryRefreshToken) {
      return inMemoryRefreshToken;
    }
    return sessionStorage.getItem(REFRESH_TOKEN_KEY);
  },

  setTokens: (accessToken: string, refreshToken: string, rememberMe: boolean = false): void => {
    if (rememberMe) {
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      localStorage.setItem(REMEMBER_ME_KEY, "true");
    } else {
      inMemoryAccessToken = accessToken;
      inMemoryRefreshToken = refreshToken;
      sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  },

  clearTokens: (): void => {
    inMemoryAccessToken = null;
    inMemoryRefreshToken = null;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(REMEMBER_ME_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    notifyAuthChange();
  },

  isAuthenticated: (): boolean => {
    return !!tokenService.getAccessToken();
  },

  restoreTokensFromSession: (): void => {
    const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
    if (accessToken && refreshToken) {
      inMemoryAccessToken = accessToken;
      inMemoryRefreshToken = refreshToken;
      notifyAuthChange();
    }
  },
};

