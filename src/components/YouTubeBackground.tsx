import { useEffect, useRef, useState } from "react";
import { getYouTubeVideoId, loadYouTubeApi, YT_STATE, type YouTubePlayer } from "@/lib/youtube";

interface YouTubeBackgroundProps {
  url: string;
}

/** YouTube shows its buttons for about 3 seconds whenever playback (re)starts. */
const CONTROLS_FADE_MS = 4000;
/** Length of the fade between the thumbnail and the video. */
const FADE_MS = 700;
/** Begin the loop this long before the end: time to fade out, then rewind before
 *  YouTube's end screen appears. */
const LOOP_LEAD_SECONDS = 1.5;
/** Extra player height above and below the picture, where YouTube puts the
 *  channel name, the video title and its logo. It falls outside the banner. */
const HIDDEN_BAR_PX = 120;

/**
 * Plays a YouTube video as a muted, looping background that covers its
 * (relatively positioned) parent.
 *
 * YouTube has no option to hide the channel name, the title or its logo, so:
 *  - the player is taller than the banner, which crops those bars away;
 *  - the video's own thumbnail covers the player until it is really playing and
 *    its buttons are gone, and again for a moment each time the video restarts
 *    (every way of looping brings the buttons back). If YouTube refuses to play (phone in low power mode,
 *    sign-in check, blocked script), visitors just keep seeing the thumbnail.
 */
export function YouTubeBackground({ url }: YouTubeBackgroundProps) {
  const videoId = getYouTubeVideoId(url);
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [smallPoster, setSmallPoster] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!videoId || !host) return;

    let cancelled = false;
    let player: YouTubePlayer | null = null;
    let revealTimer: number | undefined;
    let rewindTimer: number | undefined;
    let loopTimer: number | undefined;

    const hide = () => {
      window.clearTimeout(revealTimer);
      revealTimer = undefined;
      setVisible(false);
    };
    const revealSoon = (target: YouTubePlayer) => {
      revealTimer ??= window.setTimeout(() => {
        revealTimer = undefined;
        if (target.getPlayerState() === YT_STATE.PLAYING) setVisible(true);
      }, CONTROLS_FADE_MS);
    };
    const restart = (target: YouTubePlayer) => {
      hide();
      rewindTimer = window.setTimeout(() => {
        rewindTimer = undefined;
        target.seekTo(0, true);
        resume();
        revealSoon(target);
      }, FADE_MS);
    };
    const resume = () => {
      if (document.visibilityState === "visible") player?.playVideo?.();
    };

    setVisible(false);
    setSmallPoster(false);

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      // The API replaces this element with its iframe, so React must not own it.
      const mount = document.createElement("div");
      host.appendChild(mount);
      new YT.Player(mount, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1, mute: 1, controls: 0, disablekb: 1, fs: 0,
          iv_load_policy: 3, playsinline: 1, rel: 0,
        },
        events: {
          onReady: ({ target }) => {
            if (cancelled) { target.destroy(); return; }
            player = target;
            host.querySelector("iframe")?.setAttribute("tabindex", "-1");
            resume();
            loopTimer = window.setInterval(() => {
              // Just (re)started: the reported time may still be the old one.
              if (revealTimer !== undefined) return;
              const duration = target.getDuration();
              const nearEnd = duration > 0 && target.getCurrentTime() > duration - LOOP_LEAD_SECONDS;
              if (nearEnd && rewindTimer === undefined) restart(target);
            }, 250);
          },
          onStateChange: ({ target, data }) => {
            if (cancelled) return;
            if (data === YT_STATE.PLAYING) {
              if (rewindTimer === undefined) revealSoon(target);
            } else if (data !== YT_STATE.BUFFERING) {
              hide();
              if (data === YT_STATE.PAUSED) resume();
              if (data === YT_STATE.ENDED && rewindTimer === undefined) restart(target);
            }
          },
        },
      });
    }).catch(() => { /* keep showing the thumbnail */ });

    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelled = true;
      window.clearTimeout(revealTimer);
      window.clearTimeout(rewindTimer);
      window.clearInterval(loopTimer);
      document.removeEventListener("visibilitychange", resume);
      player?.destroy();
      host.replaceChildren();
    };
  }, [videoId]);

  if (!videoId) return null;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{ containerType: "size" }}
    >
      {/* 16:9 box that covers the banner, slightly enlarged to drop black edges */}
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          width: "max(100cqw, 177.78cqh)",
          height: "max(100cqh, 56.25cqw)",
          transform: "translate(-50%, -50%) scale(1.03)",
        }}
      >
        <div
          ref={hostRef}
          className="absolute inset-x-0 [&>iframe]:block [&>iframe]:w-full [&>iframe]:h-full"
          style={{ top: -HIDDEN_BAR_PX, bottom: -HIDDEN_BAR_PX }}
        />
        <img
          src={`https://i.ytimg.com/vi/${videoId}/${smallPoster ? "hqdefault" : "maxresdefault"}.jpg`}
          // YouTube answers with a 120px grey placeholder when the large size is missing.
          onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) setSmallPoster(true); }}
          onError={() => setSmallPoster(true)}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover transition-opacity ${visible ? "opacity-0" : "opacity-100"}`}
          style={{ transitionDuration: `${FADE_MS}ms` }}
        />
      </div>
    </div>
  );
}
