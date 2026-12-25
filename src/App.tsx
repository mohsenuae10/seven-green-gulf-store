import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import type { ComponentType, ReactNode } from "react";
import LanguageProvider from "./providers/LanguageProvider";
import { CartProvider } from "@/contexts/CartContext";
import { useStoreTheme } from "@/hooks/useStoreTheme";
import { ErrorBoundary } from "@/components/ErrorBoundary";
// import { ChatBot } from "@/components/ChatBot"; // hidden
import ScrollToTop from "@/components/ScrollToTop";
import { localizedRoutes, notFoundRoute, plainRoutes } from "./routes";

// Load the admin-chosen store theme on the first page (e.g. a landing page),
// so it is ready before the customer reaches /order.
const StoreThemePrefetch = () => {
  useStoreTheme();
  return null;
};

interface AppProps {
  queryClient: QueryClient;
  /** The build renders pages without a browser and passes its own router. */
  Router?: ComponentType<{ children: ReactNode }>;
}

const App = ({ queryClient, Router = BrowserRouter }: AppProps) => (
  <QueryClientProvider client={queryClient}>
    <StoreThemePrefetch />
    <CartProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Router>
          {/* LanguageProvider is INSIDE the router so it can read the URL */}
          <LanguageProvider>
            <ScrollToTop />
            <Routes>
              {localizedRoutes.map((r) => (
                <Route key={r.path} path={r.path} element={r.element} />
              ))}
              {localizedRoutes.map((r) => (
                <Route key={`ar-${r.path}`} path={r.path === "/" ? "/ar" : `/ar${r.path}`} element={r.element} />
              ))}
              {plainRoutes.map((r) => (
                <Route key={r.path} path={r.path} element={<ErrorBoundary>{r.element}</ErrorBoundary>} />
              ))}
              <Route path="*" element={notFoundRoute.element} />
            </Routes>
            {/* <ChatBot /> */}
          </LanguageProvider>
        </Router>
      </TooltipProvider>
    </CartProvider>
  </QueryClientProvider>
);

export default App;
