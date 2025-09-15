const express = require('express');

function extractPrefixFromRegexp(regexp) {
  try {
    // regexp.source looks like '^\\/api\\/v1(?:\\/(?=$))?\\/?$' or similar
    const s = regexp && regexp.source ? regexp.source : '';
    const match = s.match(/\\\/([^\\\(\?\:]+)/g); // get /api, /v1 parts
    if (!match) return null;
    return match.map((p) => p.replace(/\\\//g, '/')).join('');
  } catch (e) {
    return null;
  }
}

module.exports = function versioningCheck(app, swaggerSpec, options = {}) {
  const router = express.Router();
  const apiBase = options.apiBase || '/api/v1';

  router.get('/', (req, res) => {
    const registered = [];
    const mounts = new Set();
    if (app && app._router && Array.isArray(app._router.stack)) {
      app._router.stack.forEach((layer) => {
        // top-level route
        if (layer.route && layer.route.path) {
          registered.push({
            path: layer.route.path,
            methods: Object.keys(layer.route.methods).join(',').toUpperCase(),
          });
        } else if (layer.name === 'router' && layer.regexp) {
          const prefix =
            extractPrefixFromRegexp(layer.regexp) || (layer.regexp && layer.regexp.toString());
          mounts.add(prefix);
          // inspect inner router
          if (layer.handle && layer.handle.stack) {
            layer.handle.stack.forEach((fn) => {
              if (fn.route && fn.route.path) {
                registered.push({
                  path: (prefix || '') + fn.route.path,
                  methods: Object.keys(fn.route.methods).join(',').toUpperCase(),
                });
              }
            });
          }
        }
      });
    }

    const servers = swaggerSpec && swaggerSpec.servers ? swaggerSpec.servers.map((s) => s.url) : [];
    const swaggerPaths = swaggerSpec && swaggerSpec.paths ? Object.keys(swaggerSpec.paths) : [];

    // checks
    const hasApiBaseInServers = servers.some((u) =>
      u.replace(/\/+$/, '').endsWith(apiBase.replace(/\/+$/, ''))
    );
    const hasApiBaseMount = Array.from(mounts).some((m) => m && m.includes(apiBase));

    // find swagger paths that do not appear to have a mounted route (simple substring check)
    const missingRoutes = swaggerPaths.filter((p) => {
      // check if combined (any server + path) matches a registered path
      // We do a best-effort check: look for registered path that endsWith(path) or equals path
      const normalizedP = p.startsWith('/') ? p : `/${p}`;
      return !registered.some((r) => {
        // consider versions: registered may already include apiBase, or just inner path
        const rpath = r.path || '';
        return (
          rpath.endsWith(normalizedP) ||
          rpath === normalizedP ||
          rpath.endsWith(apiBase + normalizedP)
        );
      });
    });

    // find registered routes that are not prefixed with apiBase (possible legacy/unversioned)
    const unprefixedRegistered = registered.filter((r) => {
      const p = r.path || '';
      return !(p.startsWith(apiBase) || p.startsWith(`/${apiBase.replace(/^\/+/, '')}`));
    });

    res.json({
      timestamp: new Date().toISOString(),
      apiBase,
      servers,
      swaggerPathsCount: swaggerPaths.length,
      sampleSwaggerPaths: swaggerPaths.slice(0, 30),
      mounts: Array.from(mounts).filter(Boolean),
      registeredCount: registered.length,
      sampleRegistered: registered.slice(0, 40),
      hasApiBaseInServers,
      hasApiBaseMount,
      missingRoutes: missingRoutes.slice(0, 50),
      unprefixedRegistered: unprefixedRegistered.slice(0, 50),
    });
  });

  return router;
};
