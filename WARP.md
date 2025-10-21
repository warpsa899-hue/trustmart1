# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Development Commands

### Backend Commands (from `/backend`)
- **Start development**: `npm run dev` - Uses nodemon for auto-restart
- **Start production**: `npm start` or `npm run production`
- **Run tests**: `npm test` (Jest with MongoDB Memory Server)
- **Test with coverage**: `npm run test:coverage`
- **Lint code**: `npm run lint` or `npm run lint:fix` (ESLint with Airbnb config)
- **Format code**: `npm run format` (Prettier)
- **View logs**: `npm run logs:view` - Tails combined.log file
- **Database operations**:
  - Create admin: `node scripts/createAdmin.js`
  - Create sample products: `node scripts/createSampleProducts.js`
  - Setup vendor: `node scripts/setupVendor.js`

### Frontend Commands (from `/frontend`)
- **Start development**: `npm start` - React development server on port 3001
- **Build production**: `npm run build` - Optimized production build
- **Run tests**: `npm test` - Jest with React Testing Library

### Full Stack Testing
- **Test vendor flow**: `node test-vendor-flow.js` (from root)
- **Test product creation**: `node test-product-creation.js` (from root)

## Architecture Overview

### Backend Architecture (Node.js/Express/MongoDB)
The backend follows a layered architecture with clear separation of concerns:

**Core Structure:**
- `src/app.js` - Express app configuration with middleware
- `src/server.js` - Server startup with database connection
- `controllers/` - HTTP request handlers
- `services/` - Business logic layer
- `models/` - Mongoose schemas and database models
- `routes/` - API route definitions
- `middlewares/` - Cross-cutting concerns (auth, error handling)

**Key Systems:**

1. **Escrow Payment System**: 
   - All payments held in admin wallet initially
   - 92% released to vendor, 8% platform commission after delivery confirmation
   - `PlatformWallet` model tracks escrow funds and commissions
   - `escrowService.js` handles fund release logic

2. **Event-Driven Architecture**:
   - `eventEmitter.js` handles system events (order:created, order:delivered, etc.)
   - Webhook system with retry mechanism for external integrations
   - `WebhookService` with configurable retry attempts and delivery queues

3. **Multi-Wallet System**:
   - User wallets for customer funds
   - Vendor wallets for earnings (92% of order total)
   - Platform wallet for commissions and escrow
   - Support for multiple currencies (ZAR, USD, EUR)

4. **Authentication & Authorization**:
   - JWT-based authentication
   - Role-based access (user, vendor, admin)
   - Single admin account restriction for security

### Frontend Architecture (React 19/Redux Toolkit/Material-UI)
Modern React application with state management and component architecture:

**State Management:**
- Redux Toolkit with slices: `auth`, `cart`, `vendors`, `products`, `orders`, `notifications`, `messages`
- Real-time updates via Socket.io integration
- Currency context for multi-currency support

**Key Features:**
- Dark navy blue theme with retractable navigation
- Real-time notifications system
- PayPal, Stripe, and Paystack payment integration
- Escrow confirmation flow for buyers
- Vendor dashboard with sales analytics

### Database Design
MongoDB with Mongoose ODM, key collections:
- `users` - Customer/vendor accounts with role-based access
- `products` - Product catalog with vendor relationships
- `orders` - Order management with escrow tracking
- `wallets/vendorwallets/platformwallet` - Multi-wallet financial system
- `webhooks/webhookdeliveries` - Event system with delivery tracking

## Key Development Patterns

### API Versioning
- All routes prefixed with `/api/v1/`
- Swagger documentation at `/api/v1/api-docs`
- Version-specific route organization in `routes/v1/`

### Error Handling
- Centralized error middleware in `errorHandler.js`
- Consistent error response format across all endpoints
- Input validation with `express-validator` and Joi

### Security Measures
- Helmet, CORS, rate limiting, XSS protection
- MongoDB injection prevention
- JWT token-based authentication
- Bcrypt password hashing with 12 salt rounds

### Testing Strategy
- Backend: Jest with MongoDB Memory Server for isolated testing
- Frontend: React Testing Library with Jest
- Integration tests for key workflows (vendor registration, order processing)
- Test setup in `tests/setup.js` for consistent test environment

## Environment Configuration

### Backend (.env in `/backend`)
Required variables for development:
```
MONGODB_URI=mongodb://localhost:27017/ecommerce-app
JWT_SECRET=your-jwt-secret
PAYPAL_CLIENT_ID=your_paypal_client_id
STRIPE_SECRET_KEY=your_stripe_secret_key
ADMIN_EMAIL=adminthapelo@gmail.com
ADMIN_WALLET_ADDRESS=admin_wallet_address_here
```

### Frontend (.env in `/frontend`)
```
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_PAYPAL_CLIENT_ID=your_paypal_client_id
REACT_APP_STRIPE_PUBLIC_KEY=your_stripe_public_key
```

## Special Considerations

### Webhook System
- Configurable retry mechanism with exponential backoff
- Event-driven architecture for order lifecycle
- Signature verification for webhook security
- Cron job for processing failed deliveries

### Escrow Flow
- Payment → Admin escrow → Delivery confirmation → Release (92%/8% split)
- Automatic fund distribution after customer confirms delivery
- Dispute resolution through admin intervention

### Multi-Currency Support
- ZAR (South African Rand) as primary currency
- USD and EUR support in wallet system
- Currency conversion handling in frontend

### Real-time Features
- Socket.io for live order updates
- Notification system for all user types
- Real-time inventory updates
- Live payment confirmations

## Code Quality Tools
- **ESLint**: Airbnb configuration with Prettier integration
- **Prettier**: Consistent code formatting (2-space indentation, single quotes)
- **Jest**: Testing framework with coverage reporting
- **Nodemon**: Development auto-restart
- **Morgan**: HTTP request logging

## Current Status

✅ **Frontend**: React development server running on port 3000
✅ **Backend**: Node.js server running on port 4000 with MongoDB connection
✅ **Escrow System**: Fully implemented with 92%/8% vendor/platform split
✅ **Payment Integration**: Paystack test keys configured
✅ **Database**: Connected to MongoDB Atlas cluster

## Testing the Escrow System

Run the escrow calculation test:
```bash
node test-escrow-system.js
```

This verifies:
- 92% of payment goes to vendor
- 8% platform commission is calculated correctly
- Funds are held in escrow until delivery confirmation
- Proper fund distribution after escrow release

## Test Configuration

**Paystack Test Keys** (configured in backend/.env):
- Secret: `sk_test_984f0886513ce724b0b757c1a63786cb4a6ac938`
- Public: `pk_test_a569f15018363e2b2d82e7a0b81a5f650e754628`

**Frontend Environment** (.env in `/frontend`):
```
REACT_APP_API_URL=http://localhost:4000/api/v1
REACT_APP_PAYSTACK_PUBLIC_KEY=pk_test_a569f15018363e2b2d82e7a0b81a5f650e754628
```

Default admin credentials: `adminthapelo@gmail.com` / `Dinkwe@25`
