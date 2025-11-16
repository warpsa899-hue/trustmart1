// src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const { swaggerSpec } = require('./config/swagger');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');

const app = express();

// Trust proxy for deployment
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(compression());
// CORS configuration for frontend with more secure options
const corsOptions = {
  origin: process.env.FRONTEND_URL || [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
app.use(cors(corsOptions));

// Enhanced rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Stricter rate limits for auth endpoints
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 attempts per hour
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/v1/auth/login', authLimiter);

// Body parsing middleware
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Data sanitization
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// Import v1 routes
const v1Routes = {
  auth: require('./routes/authRoutes'),
  users: require('./routes/userRoutes'),
  // Uncomment routes that are needed
  products: require('./routes/productRoutes'),
  categories: require('./routes/categoryRoutes'),
  vendors: require('./routes/vendorRoutes'),
  cart: require('./routes/cartRoutes'),
  orders: require('./routes/orderRoutes'),
  // admin: require('./routes/adminRoutes'),
  // uploads: require('./routes/uploadRoutes'),
  // webhooks: require('./routes/webhookRoutes'),
  // favourites: require('./routes/favouriteRoutes'),
  // 'vendor-applications': require('./routes/vendorApplicationRoutes'),
  // reviews: require('./routes/reviewRoutes'),
  // conversations: require('./routes/conversationRoutes'),
  // settings: require('./routes/userSettingsRoutes')
};

// Mount v1 routes
app.use('/api/v1/auth', v1Routes.auth);
app.use('/api/v1/users', v1Routes.users);
app.use('/api/v1/vendors', v1Routes.vendors);
app.use('/api/v1/products', v1Routes.products);
app.use('/api/v1/categories', v1Routes.categories);
app.use('/api/v1/cart', v1Routes.cart);
app.use('/api/v1/orders', v1Routes.orders);
// Comment out routes that aren't implemented yet
// app.use('/api/v1/wallets', v1Routes.wallets);
// app.use('/api/v1/vendor-wallet', v1Routes.vendorWallet);
// app.use('/api/v1/stripe', v1Routes.stripe);
// app.use('/api/v1/admin', v1Routes.admin);
// app.use('/api/v1/messages', v1Routes.messages);
// app.use('/api/v1/ai-support', v1Routes.aiSupport);
// app.use('/api/v1/favourites', v1Routes.favourites);
// app.use('/api/v1/vendor-applications', v1Routes['vendor-applications']);
// app.use('/api/v1/reviews', v1Routes.reviews);

// Swagger documentation
app.use('/api/v1/api-docs', swaggerUi.serve);
app.get('/api/v1/api-docs', swaggerUi.setup(swaggerSpec));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome to TrustMart API',
    version: '1.0.0',
  });
});

// Handle 404 errors
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

module.exports = app;
