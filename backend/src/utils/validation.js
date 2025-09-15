const Joi = require('joi');

// Common validation schemas
const schemas = {
  // User validation
  userRegistration: Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string()
      .min(8)
      .max(128)
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])'))
      .required()
      .messages({
        'string.pattern.base':
          'Password must contain at least one lowercase letter, one uppercase letter, one number and one special character',
      }),
    role: Joi.string().valid('user', 'vendor').default('user'),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .optional(),
    shippingAddress: Joi.object({
      fullName: Joi.string().min(2).max(100).required(),
      street: Joi.string().min(5).max(200).required(),
      city: Joi.string().min(2).max(50).required(),
      state: Joi.string().min(2).max(50).required(),
      postalCode: Joi.string().min(3).max(10).required(),
      country: Joi.string().min(2).max(50).default('South Africa'),
      phone: Joi.string()
        .pattern(/^\+?[1-9]\d{1,14}$/)
        .optional(),
    }).optional(),
  }),

  userLogin: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(1).required(),
  }),

  // Product validation
  productCreate: Joi.object({
    title: Joi.string().min(2).max(200).required(),
    description: Joi.string().min(10).max(2000).required(),
    price: Joi.number().positive().precision(2).required(),
    category: Joi.string().min(2).max(50).required(),
    images: Joi.array().items(Joi.string().uri()).max(10).default([]),
    stockQty: Joi.number().integer().min(0).default(0),
    sku: Joi.string().min(3).max(50).optional(),
    weight: Joi.number().positive().optional(),
    dimensions: Joi.object({
      length: Joi.number().positive(),
      width: Joi.number().positive(),
      height: Joi.number().positive(),
    }).optional(),
    tags: Joi.array().items(Joi.string().max(30)).max(20).default([]),
  }),

  // Cart validation
  addToCart: Joi.object({
    productId: Joi.string()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required(),
    qty: Joi.number().integer().min(1).max(100).required(),
  }),

  // Order validation
  checkout: Joi.object({
    shippingAddress: Joi.object({
      fullName: Joi.string().min(2).max(100).required(),
      street: Joi.string().min(5).max(200).required(),
      city: Joi.string().min(2).max(50).required(),
      state: Joi.string().min(2).max(50).required(),
      postalCode: Joi.string().min(3).max(10).required(),
      country: Joi.string().min(2).max(50).default('South Africa'),
      phone: Joi.string()
        .pattern(/^\+?[1-9]\d{1,14}$/)
        .optional(),
    }).required(),
  }),

  // Webhook validation
  webhookCreate: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    url: Joi.string()
      .uri({ scheme: ['http', 'https'] })
      .required(),
    events: Joi.array()
      .items(
        Joi.string().valid(
          'order.created',
          'order.paid',
          'order.shipped',
          'order.delivered',
          'order.cancelled',
          'order.refunded',
          'escrow.released',
          'payment.confirmed',
          'payment.failed',
          'inventory.stock_low',
          'inventory.stock_out',
          'vendor.approved',
          'vendor.suspended',
          'user.registered',
          'product.created',
          'product.updated',
          'webhook.test'
        )
      )
      .min(1)
      .unique()
      .required(),
    headers: Joi.object().pattern(/^/, Joi.string()).optional(),
    timeout: Joi.number().integer().min(1000).max(60000).default(30000),
    retryAttempts: Joi.number().integer().min(0).max(5).default(3),
  }),

  // Pagination validation
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sort: Joi.string().max(50).optional(),
    search: Joi.string().max(100).optional(),
  }),
};

// Validation middleware factory
const validate =
  (schema, property = 'body') =>
  (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context.value,
      }));

      return res.status(422).json({
        message: 'Validation failed',
        errors,
      });
    }

    req[property] = value;
    next();
  };

module.exports = {
  schemas,
  validate,
};
