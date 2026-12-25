import { lazy, Suspense, useState, type ComponentType } from "react";

/**
 * A page whose code is downloaded only when needed. `preload()` lets the
 * browser fetch it before showing the page, so there is no loading flash when
 * the code is already there (first visit, or prefetched).
 */
export const lazyPage = <P extends object>(load: () => Promise<{ default: ComponentType<P> }>) => {
  let Loaded: ComponentType<P> | undefined;
  const loadOnce = () =>
    load().then((m) => {
      Loaded = m.default;
      return m;
    });
  const Lazy = lazy(loadOnce) as unknown as ComponentType<P>;

  const Page = (props: P) => {
    // Decided once per visit: switching from Lazy to Loaded midway would reset the page.
    const [Ready] = useState(() => Loaded);
    if (Ready) return <Ready {...props} />;
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Loading">
            <span className="w-9 h-9 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          </div>
        }
      >
        <Lazy {...props} />
      </Suspense>
    );
  };
  return Object.assign(Page, { preload: () => loadOnce().then(() => undefined) });
};
