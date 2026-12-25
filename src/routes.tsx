import { matchPath } from "react-router-dom";
import type { ReactElement } from "react";
import { INFO_PAGES } from "@/content/pages";
import { lazyPage } from "@/lib/lazyPage";
import Seo from "@/seo/Seo";

const Index = lazyPage(() => import("./pages/Index"));
const Products = lazyPage(() => import("./pages/Products"));
const ProductDetail = lazyPage(() => import("./pages/ProductDetail"));
const InfoPage = lazyPage(() => import("./pages/InfoPage"));
const Privacy = lazyPage(() => import("./pages/Privacy"));
const NotFound = lazyPage(() => import("./pages/NotFound"));
const SoapLanding = lazyPage(() => import("./pages/landing/SoapLanding"));
const ShampooLanding = lazyPage(() => import("./pages/landing/ShampooLanding"));
const Order = lazyPage(() => import("./pages/Order"));
const PaymentSuccess = lazyPage(() => import("./pages/PaymentSuccess"));
const Auth = lazyPage(() => import("./pages/Auth"));
const Admin = lazyPage(() => import("./pages/Admin"));

/** Title + "not for search engines" for pages that are only useful to one person. */
const privatePage = (path: string, title: string, page: ReactElement) => (
  <>
    <Seo title={title} description={title} path={path} noindex />
    {page}
  </>
);

export interface AppRoute {
  path: string;
  element: ReactElement;
  preload: () => Promise<void>;
  /** Source file of the page: the build uses it to find the page's code files. */
  module: string;
  /**
   * How the build writes this page:
   *  "static" – full page with its text, listed in the sitemap;
   *  "hidden" – full page, but not for search engines (landing pages, privacy);
   *  "app"    – empty shell, filled in by the browser (checkout, admin).
   */
  kind: "static" | "hidden" | "app";
}

/** Exist in both languages: "/x" (English) and "/ar/x" (Arabic). */
export const localizedRoutes: AppRoute[] = [
  { path: "/", element: <Index />, preload: Index.preload, module: "src/pages/Index.tsx", kind: "static" },
  { path: "/products", element: <Products />, preload: Products.preload, module: "src/pages/Products.tsx", kind: "static" },
  { path: "/product/:id", element: <ProductDetail />, preload: ProductDetail.preload, module: "src/pages/ProductDetail.tsx", kind: "static" },
  ...Object.keys(INFO_PAGES).map((key): AppRoute => ({
    path: INFO_PAGES[key].path,
    element: <InfoPage key={key} page={key} />,
    preload: InfoPage.preload,
    module: "src/pages/InfoPage.tsx",
    kind: "static",
  })),
  { path: "/privacy", element: <Privacy />, preload: Privacy.preload, module: "src/pages/Privacy.tsx", kind: "hidden" },
  { path: "/lp/soap", element: <SoapLanding />, preload: SoapLanding.preload, module: "src/pages/landing/SoapLanding.tsx", kind: "hidden" },
  { path: "/lp/shampoo", element: <ShampooLanding />, preload: ShampooLanding.preload, module: "src/pages/landing/ShampooLanding.tsx", kind: "hidden" },
  { path: "/order", element: <Order />, preload: Order.preload, module: "src/pages/Order.tsx", kind: "app" },
  { path: "/payment-success", element: privatePage("/payment-success", "حالة الطلب | Seven Green", <PaymentSuccess />), preload: PaymentSuccess.preload, module: "src/pages/PaymentSuccess.tsx", kind: "app" },
];

/** One address only. */
export const plainRoutes: AppRoute[] = [
  { path: "/auth", element: privatePage("/auth", "تسجيل الدخول | Seven Green", <Auth />), preload: Auth.preload, module: "src/pages/Auth.tsx", kind: "app" },
  { path: "/admin", element: privatePage("/admin", "لوحة التحكم | Seven Green", <Admin />), preload: Admin.preload, module: "src/pages/Admin.tsx", kind: "app" },
];

export const notFoundRoute: AppRoute = {
  path: "*", element: <NotFound />, preload: NotFound.preload, module: "src/pages/NotFound.tsx", kind: "hidden",
};

export const routeFor = (pathname: string): AppRoute => {
  const page = pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
  return (
    localizedRoutes.find((r) => matchPath(r.path, page)) ??
    plainRoutes.find((r) => matchPath(r.path, pathname)) ??
    notFoundRoute
  );
};

/** Download the checkout code in the background, so "Buy now" opens it at once. */
export const preloadCheckout = () => Order.preload();
