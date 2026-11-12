const dns = require('node:dns');

try {
  dns.setDefaultResultOrder('ipv4first');
  const resolver = new dns.Resolver();
  resolver.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);

  const origLookup = dns.lookup;

  dns.lookup = function (hostname, options, callback) {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    const opts = typeof options === 'number' ? { family: options } : Object.assign({}, options);

    // Keep internal container and local hostnames on default resolver
    if (
      !hostname ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === 'db' ||
      /^\d+\.\d+\.\d+\.\d+$/.test(hostname)
    ) {
      return origLookup.call(dns, hostname, opts, callback);
    }

    // Use fast public DNS for external endpoints (UploadThing, AWS S3, etc.)
    resolver.resolve4(hostname, (err, addresses) => {
      if (!err && addresses && addresses.length > 0) {
        if (opts.all) {
          const results = addresses.map((addr) => ({ address: addr, family: 4 }));
          return callback(null, results);
        }
        return callback(null, addresses[0], 4);
      }

      // Fallback to original lookup
      opts.family = 4;
      return origLookup.call(dns, hostname, opts, callback);
    });
  };
} catch (err) {
  // Gracefully continue if resolver fails
}
