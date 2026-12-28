export type UpdateStatus = 'idle' | 'checking' | 'current' | 'retrying' | 'ready' | 'app' | 'rejected' | 'steam' | 'unavailable';

/** What the desktop shell offers the page (desktop/preload.cjs). Absent on the web. */
export interface Desktop {
  /** Run from the repository, not from a packaged build. */
  dev: boolean;
  /** Tell Steam what has been earned. Safe to repeat. */
  achieve(ids: readonly string[]): void;
  isFullscreen(): boolean;
  setFullscreen(on: boolean): void;
  /** Absent in an older desktop copy that has received newer game files. */
  updates?: {
    status(): UpdateStatus;
    listen(callback: (status: UpdateStatus) => void): void;
    check(): void;
    restart(): void;
  };
  quit(): void;
}

declare global {
  interface Window { ninefoldDesktop?: Desktop }
}

export const desktop = (): Desktop | undefined => (typeof window === 'undefined' ? undefined : window.ninefoldDesktop);

/**
 * A packaged build is what players are sold, so none of the testing switches work in it: not the debug
 * panel and its key, nor anything asked for in the address (`?balance`, `?found`, `?strain` and the rest).
 */
export const isRelease = (): boolean => desktop()?.dev === false;

/** The address's own switches, or none in a release. */
export function switches(): string {
  return typeof location === 'undefined' || isRelease() ? '' : location.search;
}
