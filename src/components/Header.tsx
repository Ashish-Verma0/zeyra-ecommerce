import { Search, Menu, X, LogOut, ChevronDown, Grid3x3, ReceiptText, Settings } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useHeaderCategories } from "@/hooks/useHeaderCategories";
import { useCart } from "@/contexts/CartContext";
import { cn } from "@/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import User from "../icons/user.svg";
import Cart from "../icons/cart.svg";
import { useAuthModal } from "@/contexts/AuthModalContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/logo.svg";
import logoWhite from "@/assets/logo-white.svg";
interface HeaderProps {
  variant?: "transparent" | "solid";
}

const Header = ({ variant = "transparent" }: HeaderProps) => {
  const [activeNav, setActiveNav] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { openLogin } = useAuthModal();
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const {
    categories,
    isLoading: categoriesLoading,
    isFetchingNextPage,
    hasNextPage,
    loadMoreOnScroll,
  } = useHeaderCategories();
  const { getTotalItems } = useCart();
  const cartItemCount = getTotalItems();

  useEffect(() => {
    if (!isMobileMenuOpen) {
      setIsMobileCategoriesOpen(false);
    }
  }, [isMobileMenuOpen]);

  /** First three Saleor categories — no hardcoded nav labels. */
  const primaryNavItems = useMemo(() => {
    if (!categories?.length) return [];
    return categories.slice(1, 3).map((c) => ({
      name: c.name,
      slug: c.slug,
      path: `/products?category=${encodeURIComponent(c.slug)}`,
    }));
  }, [categories]);

  const categoryItems = useMemo(() => {
    if (categoriesLoading || !categories || categories.length === 0) {
      return [];
    }

    return categories.map((category) => ({
      name: category.name,
      slug: category.slug,
      path: `/products?category=${encodeURIComponent(category.slug)}`,
    }));
  }, [categories, categoriesLoading]);

  const userInitials = useMemo(() => {
    const first = user?.firstName?.trim()?.[0] || "";
    const last = user?.lastName?.trim()?.[0] || "";
    if (first || last) {
      return `${first}${last}`.toUpperCase();
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase();
    }
    return "?";
  }, [user]);

  const isTransparent = variant === "transparent";
  const useLightHeaderTheme = !isTransparent || isMobileMenuOpen || isHeaderHovered;
  const iconToneClass = useLightHeaderTheme ? "brightness-0" : "brightness-0 invert";

  const handleLogout = () => {
    logout();
  };

  const handleLogin = () => {
    openLogin();
  };

  return (
    <>
      <header
        onMouseEnter={() => setIsHeaderHovered(true)}
        onMouseLeave={() => setIsHeaderHovered(false)}
        className={`${
          isTransparent
            ? `absolute top-0 left-0 right-0 z-50 group mx-1 my-2 rounded-lg w-[98vw] max-w-full transition-colors duration-300 ${
                useLightHeaderTheme ? "bg-white" : "bg-transparent"
              }`
            : "relative z-50 bg-white"
        } transition-colors duration-300`}
      >
       <nav className="section-container py-3 sm:py-4 max-w-full">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <div className="hidden lg:flex items-center gap-4 xl:gap-6 flex-shrink-0">
            {primaryNavItems.map((item) => (
              <Link
                key={item.slug}
                to={item.path}
                onClick={() => setActiveNav(item.name)}
                className={`transition-colors px-2 xl:px-3 py-1.5 rounded-md whitespace-nowrap ${
                  useLightHeaderTheme ? "text-foreground" : "text-white"
                } header-link`}
              >
                {item.name}
              </Link>
            ))}
            {(categoryItems.length > 0 || categoriesLoading) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className={`flex items-center gap-1 text-xs xl:text-sm font-medium transition-colors px-2 xl:px-3 py-1.5 rounded-md whitespace-nowrap ${
                      useLightHeaderTheme ? "text-foreground hover:bg-secondary" : "text-white"
                    }`}
                  >
                    <Grid3x3 className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    <span className="hidden xl:inline">Categories</span>
                    <span className="xl:hidden">Cat</span>
                    <ChevronDown className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-56 max-h-[60vh] overflow-y-auto"
                  onScroll={loadMoreOnScroll}
                >
                  <DropdownMenuLabel>Shop by Category</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {categoriesLoading && categoryItems.length === 0 ? (
                    <DropdownMenuItem disabled className="text-muted-foreground">
                      Loading categories...
                    </DropdownMenuItem>
                  ) : (
                    categoryItems.map((item) => (
                      <DropdownMenuItem key={item.slug} asChild>
                        <Link
                          to={item.path}
                          onClick={() => setActiveNav(item.name)}
                          className="cursor-pointer"
                        >
                          {item.name}
                        </Link>
                      </DropdownMenuItem>
                    ))
                  )}
                  {isFetchingNextPage && (
                    <DropdownMenuItem disabled className="text-muted-foreground text-xs">
                      Loading more...
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`lg:hidden p-2 transition-colors duration-300 ${
                useLightHeaderTheme ? "text-foreground" : "text-white"
              }`}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>

            <Link
              to="/"
              className="flex-1 lg:flex-none text-center lg:absolute lg:left-1/2 lg:-translate-x-1/2"
            >
              <h1
                className={`text-lg sm:text-xl lg:text-2xl font-bold tracking-wider transition-colors duration-300 ${
                  useLightHeaderTheme ? "text-foreground" : "text-white"
                }`}
              >
                <img src={useLightHeaderTheme ? logo : logoWhite} alt="ZEYRA" className="w-[200px] h-[29px]" />
              </h1>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 flex-shrink-0">
            <button
              className={`p-1.5 sm:p-2 transition-colors duration-300 ${
                useLightHeaderTheme ? "text-foreground" : "text-white"
              }`}
              aria-label="Search"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </button>
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3B1550] text-[10px] font-bold text-white sm:h-9 sm:w-9 sm:text-[11px]"
                    aria-label="User menu"
                  >
                    {userInitials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[205px] rounded-[12px] border border-[#E5E7EB] bg-white p-0 shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
                  <DropdownMenuLabel className="px-4 py-3">
                    <div className="flex flex-col items-center text-center">
                      <Avatar className="h-14 w-14 border border-[#E5E7EB]">
                        <AvatarFallback className="bg-[#F3F4F6] text-[14px] font-semibold text-[#111111]">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <p className="mt-2 text-[12px] font-semibold leading-none text-[#111111]">
                        {user?.firstName || user?.lastName
                          ? `${user?.firstName || ""} ${user?.lastName || ""}`.trim()
                          : "User"}
                      </p>
                      <p className="mt-1 text-[10px] leading-none text-[#6B7280]">{user?.email ?? ""}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-[#E5E7EB]" />
                  <DropdownMenuItem asChild>
                    <Link to="/account?tab=orders" className="flex cursor-pointer items-center gap-2.5 px-4 py-2 text-[12px] text-[#111111]">
                      <ReceiptText className="h-3.5 w-3.5 text-[#111111]" />
                      <span>My Orders</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/account?tab=settings" className="flex cursor-pointer items-center gap-2.5 px-4 py-2 text-[12px] text-[#111111]">
                      <Settings className="h-3.5 w-3.5 text-[#111111]" />
                      <span>Account Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="flex cursor-pointer items-center gap-2.5 px-4 py-2 text-[12px] text-[#111111] focus:text-[#111111]">
                    <LogOut className="h-3.5 w-3.5 text-[#111111]" />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <button
                onClick={handleLogin}
                className={`flex items-center gap-1 p-1.5 sm:p-2 transition-colors duration-300 ${
                  useLightHeaderTheme ? "text-foreground" : "text-white"
                }`}
                aria-label="Open login popup"
              >
                <img src={User} alt="User Icon" className={`w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 ${iconToneClass}`} />
              </button>
            )}
            <Link
              to="/cart"
              className={`p-1.5 sm:p-2 transition-colors duration-300 relative ${
                useLightHeaderTheme ? "text-foreground" : "text-white"
              }`}
              aria-label="Shopping cart"
            >
               <img src={Cart} alt="Cart" className={`w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 ${iconToneClass}`} />
              {cartItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-primary text-primary-foreground text-[9px] sm:text-[10px] font-bold rounded-full flex items-center justify-center">
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </span>
              )}
            </Link>
           
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="lg:hidden mt-4 pb-4 border-t border-border/20 max-h-[70vh] overflow-y-auto">
            <div className="flex flex-col gap-1 pt-4">
              {primaryNavItems.map((item) => (
                <Link
                  key={item.slug}
                  to={item.path}
                  onClick={() => {
                    setActiveNav(item.name);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`text-sm font-medium transition-colors px-3 py-2.5 rounded-md ${
                    isTransparent && !isMobileMenuOpen
                      ? "text-white hover:bg-white/20"
                      : "text-foreground hover:bg-secondary"
                  }`}
                >
                  {item.name}
                </Link>
              ))}
              {(categoryItems.length > 0 || categoriesLoading) && (
                <Collapsible
                  open={isMobileCategoriesOpen}
                  onOpenChange={setIsMobileCategoriesOpen}
                  className="mt-1 px-1"
                >
                  <CollapsibleTrigger
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                      isTransparent && !isMobileMenuOpen
                        ? "text-white hover:bg-white/20"
                        : "text-foreground hover:bg-secondary"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Grid3x3 className="h-4 w-4" />
                      Categories
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-200",
                        isMobileCategoriesOpen && "rotate-180"
                      )}
                    />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div
                      className="mt-1 max-h-[40vh] overflow-y-auto rounded-md"
                      onScroll={loadMoreOnScroll}
                    >
                      <div className="flex flex-col gap-1 px-2 pb-2">
                        {categoriesLoading && categoryItems.length === 0 ? (
                          <p className="px-3 py-2 text-sm text-muted-foreground">
                            Loading categories...
                          </p>
                        ) : (
                          categoryItems.map((item) => (
                            <Link
                              key={item.slug}
                              to={item.path}
                              onClick={() => {
                                setActiveNav(item.name);
                                setIsMobileMenuOpen(false);
                                setIsMobileCategoriesOpen(false);
                              }}
                              className={cn(
                                "text-sm font-medium transition-colors px-3 py-2.5 rounded-md",
                                isTransparent && !isMobileMenuOpen
                                  ? "text-white hover:bg-white/20"
                                  : "text-foreground hover:bg-secondary"
                              )}
                            >
                              {item.name}
                            </Link>
                          ))
                        )}
                        {isFetchingNextPage && (
                          <p className="px-3 py-2 text-xs text-muted-foreground">
                            Loading more...
                          </p>
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}
            </div>
          </div>
        )}
        </nav>
      </header>

    </>
  );
};

export default Header;
