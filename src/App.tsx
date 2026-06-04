import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { queryClient } from "@/app/queryClient";
import { tokenService } from "@/utils/tokenService";
import { CartProvider } from "@/contexts/CartContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import Index from "./pages/Index";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import ForgotPassword from "./pages/ForgotPassword";
import ProductRegistration from "./pages/ProductRegistration";
import Profile from "./pages/Profile";
import Cart from "./pages/Cart";
import OrderSuccess from "./pages/OrderSuccess";
import OrderDetail from "./pages/OrderDetail";
import NotFound from "./pages/NotFound";
import AccountDashboard from "./pages/AccountDashboard";
import Login from "./pages/Login";
import AccountConfirm from "./pages/AccountConfirm";
import ResetPassword from "./pages/ResetPassword";
import ProtectedRoute from "@/components/ProtectedRoute";
import { AuthModalProvider } from "@/contexts/AuthModalContext";

import ContactUs from "./pages/ContactUs";
import Faq from "./pages/Faq";
import RegistrationPage from "./pages/RegistrationPage";
 
const App = () => {
  useEffect(() => {
    tokenService.restoreTokensFromSession();
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthModalProvider>
            <CartProvider>
            <WishlistProvider>
            <Routes>
              <Route path="/signup" element={<RegistrationPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/account/confirm" element={<AccountConfirm />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/product-registration" element={<ProductRegistration />} />
              <Route path="/" element={<Index />} />
              <Route path="/products" element={<Products />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route path="/cart" element={<Cart />} />
              <Route path="/order-success" element={<OrderSuccess />} />
              <Route path="/orders/:orderRef" element={<OrderDetail />} />
              <Route
                path="/account/orders/:orderRef"
                element={<OrderDetail />}
              />
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <AccountDashboard />
                  </ProtectedRoute>
                }
              />
             
              <Route path="/contact-us" element={<ContactUs />} />
              <Route path="/faq" element={<Faq />} />
              <Route path="/accountdashboard" element={<Navigate to="/account" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </WishlistProvider>
            </CartProvider>
            </AuthModalProvider>
          </BrowserRouter>
        </TooltipProvider>
    </QueryClientProvider>
  );
};
 
export default App;
 