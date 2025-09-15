const packages = [
  'swagger-ui-express',
  'swagger-jsdoc',
  'express-version-route',
  'express-versioning',
  'express',
  'morgan'
];

packages.forEach((pkg) => {
  try {
    const p = require(pkg + '/package.json');
    console.log(`${pkg}: installed, version ${p.version}`);
  } catch (err) {
    console.log(`${pkg}: NOT installed or not resolvable (${err.code || err.message})`);
  }
});