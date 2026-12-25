import { getYouTubeBackgroundEmbedUrl } from "@/lib/youtube";

interface YouTubeBackgroundProps {
  url: string;
}

/**
 * Renders a muted, looping, chrome-less YouTube embed that fills its
 * (relatively positioned) parent completely.
 *
 * Unlike a plain <video>, the YouTube player already stretches its picture to
 * 100% of the iframe's own box (it does not letterbox to preserve the source's
 * aspect ratio), so simply sizing the iframe to the full parent is enough —
 * no extra scaling/cropping trick is needed here.
 */
export function YouTubeBackground({ url }: YouTubeBackgroundProps) {
  const embedUrl = getYouTubeBackgroundEmbedUrl(url);
  if (!embedUrl) return null;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <iframe
        src={embedUrl}
        className="absolute inset-0 w-full h-full"
        style={{ border: 0 }}
        allow="autoplay; encrypted-media; picture-in-picture"
        title="Banner video"
      />
    </div>
  );
}
