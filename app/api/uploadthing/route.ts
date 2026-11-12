import dns from 'node:dns';
import { createRouteHandler } from 'uploadthing/next';
import { ourFileRouter } from './core';

// Ensure IPv4 priority for containerized environments without IPv6 routes
try {
  dns.setDefaultResultOrder('ipv4first');
  const origLookup = dns.lookup;
  // @ts-expect-error fallback patch for environments with unrouted IPv6
  dns.lookup = function (hostname: string, options: any, callback: any) {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    const opts = typeof options === 'number' ? { family: options } : { ...options };
    if (!opts.family) opts.family = 4;
    return (origLookup as any).call(dns, hostname, opts, callback);
  };
} catch {
  // Ignore in environments where dns is not configurable
}

export const runtime = 'nodejs';

export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});
