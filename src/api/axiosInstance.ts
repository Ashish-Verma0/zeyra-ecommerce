import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { API_ROUTES, GRAPHQL_MUTATIONS } from "./apiRoutes";
import { GRAPHQL_DIRECT_FALLBACK_URL } from "@/config/saleorEnv";
import { tokenService } from "@/utils/tokenService";

const PROXY_FALLBACK_STATUSES = new Set([404, 405, 502, 503, 504]);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const handleTokenRefresh = async (originalRequest: InternalAxiosRequestConfig & { _retry?: boolean }) => {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    })
      .then((token) => {
        if (originalRequest.headers && token) {
          originalRequest.headers.Authorization = `Bearer ${token}`;
        }
        return axiosInstance(originalRequest);
      })
      .catch((err) => {
        return Promise.reject(err);
      });
  }

  originalRequest._retry = true;
  isRefreshing = true;

  const refreshToken = tokenService.getRefreshToken();

  if (!refreshToken) {
    tokenService.clearTokens();
    processQueue(new Error("No refresh token"), null);
    isRefreshing = false;
    window.location.href = "/";
    return Promise.reject(new Error("No refresh token"));
  }

  try {
    const response = await axios.post(
      API_ROUTES.GRAPHQL,
      {
        query: GRAPHQL_MUTATIONS.TOKEN_REFRESH,
        variables: {
          refreshToken: refreshToken,
        },
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (response.data?.errors) {
      throw new Error(response.data.errors[0]?.message || "Token refresh failed");
    }

    const data = response.data?.data?.tokenRefresh;

    if (data?.errors && data.errors.length > 0) {
      const errorMessage = data.errors[0].message || "Token refresh failed";
      
      if (errorMessage.includes("expired") || errorMessage.includes("ExpiredSignatureError") || errorMessage.includes("Invalid")) {
        tokenService.clearTokens();
        processQueue(new Error("Refresh token expired"), null);
        isRefreshing = false;
        window.location.href = "/";
        return Promise.reject(new Error("Refresh token expired. Please login again."));
      }
      
      throw new Error(errorMessage);
    }

    if (data?.token) {
      const rememberMe = localStorage.getItem("rememberMe") === "true";
      const currentRefreshToken = tokenService.getRefreshToken();
      
      if (!currentRefreshToken) {
        tokenService.clearTokens();
        processQueue(new Error("No refresh token"), null);
        isRefreshing = false;
        window.location.href = "/";
        return Promise.reject(new Error("No refresh token"));
      }

      tokenService.setTokens(data.token, currentRefreshToken, rememberMe);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
      }

      processQueue(null, data.token);
      isRefreshing = false;

      return axiosInstance(originalRequest);
    } else {
      throw new Error("Token refresh failed - no token received");
    }
  } catch (refreshError) {
    processQueue(refreshError, null);
    tokenService.clearTokens();
    isRefreshing = false;
    window.location.href = "/";
    return Promise.reject(refreshError);
  }
};

const axiosInstance = axios.create({
  baseURL: API_ROUTES.GRAPHQL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenService.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => {
    const graphqlErrors = response.data?.errors;
    if (graphqlErrors && Array.isArray(graphqlErrors)) {
      const expiredError = graphqlErrors.find(
        (err: any) =>
          err.message?.includes("expired") ||
          err.message?.includes("ExpiredSignatureError") ||
          err.extensions?.exception?.code === "ExpiredSignatureError"
      );

      if (expiredError) {
        const originalRequest = response.config as InternalAxiosRequestConfig & { _retry?: boolean };
        if (!originalRequest._retry) {
          return handleTokenRefresh(originalRequest);
        }
      }
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
      _proxyFallback?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      return handleTokenRefresh(originalRequest);
    }

    const status = error.response?.status;
    if (
      GRAPHQL_DIRECT_FALLBACK_URL &&
      originalRequest &&
      !originalRequest._proxyFallback &&
      status !== undefined &&
      PROXY_FALLBACK_STATUSES.has(status) &&
      (originalRequest.baseURL === "/api/graphql/" || originalRequest.baseURL === "/api/graphql")
    ) {
      originalRequest._proxyFallback = true;
      originalRequest.baseURL = GRAPHQL_DIRECT_FALLBACK_URL;
      return axiosInstance(originalRequest);
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
