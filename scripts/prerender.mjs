/**
 * Writes every public page as a complete HTML file (text, title, canonical
 * address, structured data), so that search engines, AI assistants and slow
 * phones get the content without running JavaScript.
 *
 * Runs after `vite build` and `vite build --ssr` (see "build" in package.json).
 * Any problem stops the build: the live site then simply keeps its last version.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dist = path.resolve("dist");
const ssrDir = path.resolve("dist-ssr");

process.env.NODE_ENV = "production";
// The store code expects a browser: give it empty stand-ins.
const memory = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.localStorage = memory;
globalThis.sessionStorage = memory;
globalThis.WebSocket ??= class {};

const entry = fs.readdirSync(ssrDir).find((f) => /^entry-server\.m?js$/.test(f));
const app = await import(pathToFileURL(path.join(ssrDir, entry)).href);

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
for (const mark of ["<!--app-head-->", "<!--app-html-->", "<!--app-data-->"]) {
  if (!template.includes(mark)) throw new Error(`index.html is missing ${mark}`);
}
const manifestPath = path.join(dist, ".vite", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

/* ── Data ─────────────────────────────────────────────────────────────── */
let data;
for (let attempt = 1; ; attempt++) {
  try {
    data = await app.fetchStorefront();
    break;
  } catch (error) {
    if (attempt === 4) throw new Error(`Could not read the products from the database: ${error?.message ?? error}`);
    await new Promise((r) => setTimeout(r, attempt * 2000));
  }
}
if (data.products.length === 0) throw new Error("The database returned no active products.");
await app.prepare(data);

/* ── Page writing ─────────────────────────────────────────────────────── */
const escapeScript = (json) => json.replace(/</g, "\\u003c");
const dataTag = `<script>window.__SG_DATA__=${escapeScript(JSON.stringify(data))}</script>`;

/** Tell the browser which code files this page needs, so they download in parallel. */
const preloadsFor = (module) => {
  const seen = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk || seen.has(key)) return;
    seen.add(key);
    chunk.imports?.forEach(visit);
  };
  visit(module);
  return [...seen]
    .map((key) => `/${manifest[key].file}`)
    .filter((file) => !template.includes(file))
    .map((file) => `<link rel="modulepreload" crossorigin href="${file}">`)
    .join("\n    ");
};

const fill = ({ language, head, html, module, withData }) =>
  template
    .replace('<html lang="ar" dir="rtl">', `<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}">`)
    .replace("<!--app-head-->", () => `${head}\n    ${preloadsFor(module)}`)
    .replace("<!--app-html-->", () => html)
    .replace("<!--app-data-->", () => (withData ? dataTag : ""));

const write = (url, content) => {
  const file = path.join(dist, url === "/" ? "index.html" : `${url.slice(1)}.html`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const shellHead =
  '<title data-react-helmet="true">Seven Green | سفن جرين</title>\n    <meta data-react-helmet="true" name="robots" content="noindex, follow">';
const spinner =
  '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center"><span class="w-9 h-9 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></span></div>';

const pages = app.listPages(data);
const written = new Map();
for (const page of pages) {
  const isShell = page.kind === "app";
  const { html, head } = isShell ? { html: spinner, head: shellHead } : app.render(page.url);
  const content = fill({ language: page.language, head, html, module: page.module, withData: !isShell });
  write(page.url, content);
  written.set(page.url, { ...page, content });
}
// Products added after this build open through this shell (see vercel.json).
write("/app", fill({ language: "ar", head: shellHead, html: spinner, module: "src/pages/ProductDetail.tsx", withData: false }));
const notFound = app.render("/404");
write("/404", fill({ language: "en", head: notFound.head, html: notFound.html, module: "src/pages/NotFound.tsx", withData: true }));

/* ── Sitemap ──────────────────────────────────────────────────────────── */
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const infoDates = Object.fromEntries(Object.values(app.INFO_PAGES).map((p) => [p.path, p.updated]));
const textsUpdated = Object.values(infoDates).sort().at(-1);
const productDate = (p) => [p.updatedAt?.slice(0, 10) ?? "", textsUpdated].sort().at(-1);
const newest = data.products.map(productDate).sort().at(-1);
const listed = pages.filter((p) => p.kind === "static");
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${listed
  .map((page) => {
    const product = data.products.find((p) => app.productPath(p.id) === page.path);
    const alternates = [["en", "en"], ["ar", "ar"], ["x-default", "en"]]
      .map(([code, lang]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${xml(app.absoluteUrl(page.path, lang))}"/>`)
      .join("\n");
    const images = (product?.images ?? [])
      .filter((i) => i.url.startsWith("http"))
      .map((i) => `\n    <image:image><image:loc>${xml(i.url)}</image:loc></image:image>`)
      .join("");
    const lastmod = product ? productDate(product) : infoDates[page.path] ?? newest;
    return `  <url>\n    <loc>${xml(app.absoluteUrl(page.path, page.language))}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates}${images}\n  </url>`;
  })
  .join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(dist, "sitemap.xml"), sitemap);

/* ── Summary for AI assistants (llms.txt) ─────────────────────────────── */
const en = (key) => app.INFO_PAGES[key].en;
fs.writeFileSync(
  path.join(dist, "llms.txt"),
  `# Seven Green (سفن جرين, 七绿, SEVENGREEN)

> sevensgreen.com is the official Seven Green online store. It sells Seven Green hair products: a solid, triangular green shampoo bar ("Seven Green soap") and a 500 ml liquid shampoo. Shipping is free. Payment by card, Apple Pay or Google Pay, charged in Saudi riyals (SAR). The products are cosmetic cleansers, not a treatment for hair loss.

## Products
${data.products
  .map((p) => `- [${p.text.en.name}](${app.absoluteUrl(app.productPath(p.id), "en")}): SAR ${p.price}, ${p.inStock ? "in stock" : "out of stock"}. ${p.text.en.description.split("\n")[0]}`)
  .join("\n")}

## Guides
${Object.keys(app.INFO_PAGES)
  .map((key) => `- [${en(key).h1}](${app.absoluteUrl(app.INFO_PAGES[key].path, "en")}): ${en(key).description}`)
  .join("\n")}

## Arabic / العربية
${Object.values(app.INFO_PAGES)
  .map((p) => `- [${p.ar.h1}](${app.absoluteUrl(p.path, "ar")})`)
  .join("\n")}
`,
);

/* ── Checks ───────────────────────────────────────────────────────────── */
const problems = [];
const count = (text, re) => (text.match(re) ?? []).length;
const titles = new Map();
const known = new Set([...written.keys()]);
for (const [url, { kind, content, path: pagePath, language }] of written) {
  const report = (text) => problems.push(`${url}: ${text}`);
  if (kind === "app") {
    if (!content.includes("noindex")) report("must be noindex");
    continue;
  }
  const head = content.slice(0, content.indexOf("</head>"));
  const title = head.match(/<title[^>]*>([^<]+)<\/title>/)?.[1];
  if (count(head, /<title/g) !== 1 || !title) report("needs exactly one title");
  if (count(head, /name="description"/g) !== 1) report("needs exactly one description");
  if (count(content, /<h1[\s>]/g) !== 1) report(`has ${count(content, /<h1[\s>]/g)} main headings (h1)`);
  if (kind === "static") {
    if (titles.has(title)) report(`has the same title as ${titles.get(title)}`);
    titles.set(title, url);
    if (head.includes("noindex")) report("is noindex");
    if (count(head, /rel="canonical"/g) !== 1 || !head.includes(`rel="canonical" href="${app.absoluteUrl(pagePath, language)}"`)) report("wrong canonical address");
    if (count(head, /hreflang=/g) !== 3) report("needs three language links");
    for (const code of ["ar", "en", "x-default"]) {
      const target = app.absoluteUrl(pagePath, code === "ar" ? "ar" : "en");
      if (!head.includes(`hreflang="${code}" href="${target}"`) || !known.has(new URL(target).pathname)) {
        report(`wrong or missing ${code} alternate`);
      }
    }
    if (!head.includes(`<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}"`)) {
      report("wrong page language or direction");
    }
  } else if (!head.includes("noindex")) report("must be noindex");
  for (const [, json] of content.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) JSON.parse(json);
  for (const [, href] of content.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
    if (!known.has(href)) report(`links to a page that does not exist: ${href}`);
  }
}
if (problems.length) throw new Error(`Page checks failed:\n- ${[...new Set(problems)].join("\n- ")}`);

fs.rmSync(path.join(dist, ".vite"), { recursive: true });
fs.rmSync(ssrDir, { recursive: true });
console.log(`Wrote ${written.size} pages (${listed.length} in the sitemap); all page checks passed.`);
