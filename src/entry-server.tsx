import { QueryClient } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { Helmet } from "react-helmet";
import { StaticRouter } from "react-router-dom/server";
import type { ReactNode } from "react";
import App from "./App";
import { INFO_PAGES } from "./content/pages";
import { fetchStorefront, setStorefrontSeed, type Storefront } from "./data/storefront";
import { localizedRoutes, notFoundRoute, plainRoutes, routeFor } from "./routes";
import { SITE_URL, absoluteUrl, localizedPath, productPath } from "./seo/config";

/** Used only by scripts/prerender.mjs while building the site. */
export { INFO_PAGES, SITE_URL, absoluteUrl, fetchStorefront, localizedPath, productPath, routeFor };

export const prepare = async (data: Storefront) => {
  setStorefrontSeed(data);
  await Promise.all([...localizedRoutes, ...plainRoutes, notFoundRoute].map((r) => r.preload()));
};

export const listPages = (data: Storefront) => {
  const pages = localizedRoutes.flatMap((r) =>
    r.path.includes(":id") ? data.products.map((p) => ({ ...r, path: productPath(p.id) })) : [r],
  );
  return [
    ...pages.flatMap(({ path, kind, module }) =>
      (["en", "ar"] as const).map((language) => ({ path, url: localizedPath(path, language), language, kind, module })),
    ),
    ...plainRoutes.map(({ path, kind, module }) => ({ path, url: path, language: "ar" as const, kind, module })),
  ];
};

export const render = (url: string) => {
  const Router = ({ children }: { children: ReactNode }) => <StaticRouter location={url}>{children}</StaticRouter>;
  const html = renderToString(<App queryClient={new QueryClient()} Router={Router} />);
  const helmet = Helmet.renderStatic();
  const head = [helmet.title, helmet.meta, helmet.link, helmet.script].map((tag) => tag.toString()).filter(Boolean).join("\n    ");
  return { html, head };
};
