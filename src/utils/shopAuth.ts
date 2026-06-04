import { tokenService } from "@/utils/tokenService";

export class ShopLoginRequiredError extends Error {
  constructor() {
    super("LOGIN_REQUIRED");
    this.name = "ShopLoginRequiredError";
  }
}

export function isShopLoginRequiredError(error: unknown): boolean {
  return error instanceof ShopLoginRequiredError;
}

export function getShopReturnUrl(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}`;
}

export function assertShopAuthenticated(): void {
  if (!tokenService.isAuthenticated()) {
    throw new ShopLoginRequiredError();
  }
}
