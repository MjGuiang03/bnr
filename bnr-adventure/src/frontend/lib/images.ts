// Which photo links next/image may resize. Must match images.remotePatterns in next.config.js:
// only our own hosts go through the optimizer, so it cannot be used as a free image proxy.
const OPTIMIZABLE = /^https:\/\/(images\.unsplash\.com|[^/]+\.r2\.dev)\//;

/** True when next/image may resize this URL. Pass `unoptimized={!canOptimize(src)}` for any other link. */
export const canOptimize = (src: string) => OPTIMIZABLE.test(src);
