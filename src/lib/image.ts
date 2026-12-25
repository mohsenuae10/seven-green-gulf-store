/**
 * Product and banner photos are stored as large originals. In production
 * Vercel resizes and compresses them (settings: "images" in vercel.json);
 * anywhere else (local preview) the original is used.
 */
const RESIZABLE = "https://dnvchztawygtkdddsiwn.supabase.co/storage/v1/object/public/";

/** Must match "images.sizes" in vercel.json. */
export const IMAGE_WIDTHS = [160, 384, 640, 828, 1200] as const;
type Width = (typeof IMAGE_WIDTHS)[number];

const resized = (url: string, width: Width) => `/_vercel/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;

export const imageProps = (url: string, widths: Width[], sizes: string) => {
  if (!import.meta.env.VITE_RESIZE_IMAGES || !url.startsWith(RESIZABLE)) return { src: url };
  return {
    src: resized(url, widths[widths.length - 1]),
    srcSet: widths.map((w) => `${resized(url, w)} ${w}w`).join(", "),
    sizes,
  };
};

/** If resizing is unavailable, show the original; if that fails too, the store logo. */
export const imageFallback = (original: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  const step = Number(img.dataset.fallback ?? 0);
  if (step >= 2) return;
  img.dataset.fallback = String(step + 1);
  img.removeAttribute("srcset");
  img.src = step === 0 && img.src !== original ? original : "/images/sevengreen-logo.webp";
};
