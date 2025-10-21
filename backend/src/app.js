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
// CORS configuration for frontend
const corsOptions = {
  origin: [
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

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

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
  vendors: require('./routes/vendorRoutes'),
  products: require('./routes/productRoutes'),
  cart: require('./routes/cartRoutes'),
  orders: require('./routes/orderRoutes'),
  wallets: require('./routes/walletRoutes'),
  vendorWallet: require('./routes/vendorWalletRoutes'),
  stripe: require('./routes/stripeRoutes'),
  paystack: require('./routes/paystackRoutes'),
  admin: require('./routes/adminRoutes'),
  messages: require('./routes/messageRoutes'),
  aiSupport: require('./routes/aiSupport'),
};

// Mount v1 routes
app.use('/api/v1/auth', v1Routes.auth);
app.use('/api/v1/vendors', v1Routes.vendors);
app.use('/api/v1/products', v1Routes.products);
app.use('/api/v1/cart', v1Routes.cart);
app.use('/api/v1/orders', v1Routes.orders);
app.use('/api/v1/wallets', v1Routes.wallets);
app.use('/api/v1/vendor-wallet', v1Routes.vendorWallet);
app.use('/api/v1/stripe', v1Routes.stripe);
app.use('/api/v1/paystack', v1Routes.paystack);
app.use('/api/v1/admin', v1Routes.admin);
app.use('/api/v1/messages', v1Routes.messages);
app.use('/api/v1/ai-support', v1Routes.aiSupport);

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

// Handle 404 errors
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

module.exports = app;
