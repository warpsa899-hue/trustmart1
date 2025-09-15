const fs = require('fs');
const path = require('path');
const express = require('express');

module.exports = (app) => {
  const router = express.Router();

  router.get('/', (req, res) => {
    const projectRoot = path.join(process.cwd(), 'backend', 'src');
    const routesDir = path.join(projectRoot, 'routes');
    const controllersDir = path.join(projectRoot, 'controllers');

    const routesFiles = fs.existsSync(routesDir)
      ? fs.readdirSync(routesDir).filter((f) => f.endsWith('.js'))
      : [];

    const controllersFiles = fs.existsSync(controllersDir)
      ? fs.readdirSync(controllersDir).filter((f) => f.endsWith('.js'))
      : [];

    // report which route files have corresponding controllers
    const routeReports = routesFiles.map((f) => {
      const name = f.replace(/Routes?\.js$/i, '').replace('.js', '');
      const controllerName = `${name}Controller.js`;
      return {
        routeFile: f,
        controllerExpected: controllerName,
        controllerExists: controllersFiles.includes(controllerName),
      };
    });

    // collect registered routes from app
    const registered = [];
    if (app && app._router && app._router.stack) {
      app._router.stack.forEach((layer) => {
        if (layer.route && layer.route.path) {
          const methods = Object.keys(layer.route.methods).join(',').toUpperCase();
          registered.push({ path: layer.route.path, methods });
        } else if (layer.name === 'router' && layer.handle && layer.handle.stack) {
          layer.handle.stack.forEach((ln) => {
            if (ln.route && ln.route.path) {
              const methods = Object.keys(ln.route.methods).join(',').toUpperCase();
              registered.push({ path: ln.route.path, methods });
            }
          });
        }
      });
    }

    res.json({
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV || 'development',
      routesOnDisk: routesFiles,
      controllersOnDisk: controllersFiles,
      routeReports,
      registeredRoutes: registered,
    });
  });

  return router;
};
