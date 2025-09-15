const path = require('path');

let pkg = { name: 'ecommerce-api', version: '1.0.0' };
try {
  const pkgPath = path.join(process.cwd(), 'backend', 'package.json');
  const altPkgPath = path.join(process.cwd(), 'package.json');
  try { pkg = require(pkgPath); } catch (e) { pkg = require(altPkgPath); }
} catch (e) { /* ignore */ }

const defaultPort = process.env.PORT || 4000;
const apiBasePath = process.env.SWAGGER_BASE_PATH || '/api/v1';
const defaultServerUrl = process.env.SWAGGER_BASE_URL || `http://localhost:${defaultPort}`;

const baseDef = {
  openapi: '3.0.1',
  info: {
    title: pkg.name || 'E-Commerce API',
    version: pkg.version || '1.0.0',
    description: 'E-Commerce API (v1)'
  },
  servers: [{ url: defaultServerUrl }],
  paths: {},
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  }
};

let swaggerSpec = { ...baseDef };

try {
  // try to build with swagger-jsdoc if available
  // eslint-disable-next-line global-require
  const swaggerJSDoc = require('swagger-jsdoc');

  const apis = [
    path.join(process.cwd(), 'backend', 'src', 'routes', '**', '*.js'),
    path.join(process.cwd(), 'backend', 'src', '**', '*.js'),
    path.join(process.cwd(), 'src', 'routes', '**', '*.js'),
    path.join(process.cwd(), 'src', '**', '*.js')
  ];

  const options = { definition: baseDef, apis };
  const generated = swaggerJSDoc(options);

  // Ensure basic shape
  swaggerSpec = generated && typeof generated === 'object' ? generated : { ...baseDef };
  if (!swaggerSpec.servers || !swaggerSpec.servers.length) swaggerSpec.servers = [{ url: defaultServerUrl }];

  // normalize paths
  swaggerSpec.paths = swaggerSpec.paths || {};
  console.info('[swagger] swagger-jsdoc built spec with', Object.keys(swaggerSpec.paths).length, 'paths');

} catch (err) {
  console.warn('[swagger] swagger-jsdoc not available or failed:', err && err.message ? err.message : err);
  swaggerSpec = { ...baseDef };
}

// Ensure servers include the API base path so "Try it out" targets /api/v1
try {
  if (!swaggerSpec.servers || !Array.isArray(swaggerSpec.servers) || swaggerSpec.servers.length === 0) {
    swaggerSpec.servers = [{ url: `${defaultServerUrl}${apiBasePath}`, description: 'Primary API server (v1)' }];
  } else {
    swaggerSpec.servers = swaggerSpec.servers.map(s => {
      const u = (s.url || defaultServerUrl).replace(/\/+$/, '');
      return { ...s, url: u + apiBasePath };
    });
  }
} catch (e) {
  // fallback: ensure minimal server entry
  swaggerSpec.servers = [{ url: `${defaultServerUrl}${apiBasePath}`, description: 'Primary API server (v1)' }];
}

// sanity: always ensure minimal structure
if (!swaggerSpec.paths) swaggerSpec.paths = {};
if (!swaggerSpec.info) swaggerSpec.info = baseDef.info;

module.exports = { swaggerSpec };