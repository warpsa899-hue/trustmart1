// src/config/swagger.js
const path = require('path');
const swaggerJSDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'E-Commerce Multi-Vendor API',
      version: '1.0.0',
      description:
        'REST API with authentication, vendor management, products, cart, orders, and wallets',
    },
    servers: [
      {
        url: 'http://localhost:4000/api/v1',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/v1/*.js'], // Version-specific route documentation
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = { swaggerSpec };
