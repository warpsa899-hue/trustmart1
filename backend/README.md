# E-commerce Backend API

A robust, scalable Node.js backend for an e-commerce platform with features including user authentication, product management, cart functionality, order processing, payment handling via wallet system, and webhook integrations.

## Features

- **User Management**: Registration, authentication, and role-based access control (user, vendor, admin)
- **Product Management**: CRUD operations for products with search, filtering, and categorization
- **Shopping Cart**: Add, update, remove items with real-time inventory validation
- **Order Processing**: Create orders, manage order lifecycle, shipping calculation
- **Wallet System**: Secure payment processing with transaction history and escrow protection
- **Vendor Management**: Vendor registration, product management, and sales analytics
- **Webhook System**: Event-driven architecture with configurable webhook endpoints and retry mechanism
- **Security**: JWT authentication, input validation, and error handling

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (jsonwebtoken)
- **Security**: bcryptjs, helmet, express-validator
- **Logging**: morgan
- **Email**: nodemailer
- **Scheduled Tasks**: node-cron
- **HTTP Client**: axios

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB instance (local or Atlas)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
3. Configure environment variables (copy `.env.example` to `.env` and update values)
4. Start the development server:
   ```bash
   npm run dev
   ```

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```
MONGO_URI=your_mongodb_connection_string
PORT=4000
NODE_ENV=development
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
SMTP_HOST=your_smtp_host
SMTP_PORT=your_smtp_port
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
BCRYPT_SALT_ROUNDS=12
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and get JWT token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token

### Products

- `GET /api/products` - List all products with filtering and pagination
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create a new product (vendor/admin)
- `PUT /api/products/:id` - Update a product (vendor/admin)
- `DELETE /api/products/:id` - Delete a product (vendor/admin)

### Cart

- `GET /api/cart` - Get current user's cart
- `POST /api/cart/items` - Add item to cart
- `PUT /api/cart/items/:id` - Update cart item quantity
- `DELETE /api/cart/items/:id` - Remove item from cart
- `DELETE /api/cart` - Clear cart

### Orders

- `POST /api` - Create a new order from cart
- `GET /api/orders` - List user's orders
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id/status` - Update order status (vendor/admin)

### Wallet

- `GET /api/wallets/me` - Get current user's wallet
- `POST /api/wallets/deposit` - Add funds to wallet
- `POST /api/wallets/withdraw` - Withdraw funds from wallet
- `GET /api/wallets/transactions` - Get transaction history

### Vendors

- `GET /api/vendors` - List all vendors
- `GET /api/vendors/:slug` - Get vendor details
- `GET /api/vendors/:slug/products` - Get vendor's products

### Webhooks

- `POST /api/webhooks` - Register a new webhook endpoint
- `GET /api/webhooks` - List registered webhooks
- `DELETE /api/webhooks/:id` - Delete a webhook
- `GET /api/webhooks/deliveries` - View webhook delivery history

## Architecture

The application follows a modular architecture with clear separation of concerns:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Implement business logic
- **Models**: Define data structures and database schemas
- **Routes**: Define API endpoints and connect to controllers
- **Middlewares**: Handle cross-cutting concerns like authentication and error handling
- **Utils**: Provide helper functions and utilities
- **Config**: Store application configuration

## Event System

The application uses an event-driven architecture for decoupled communication between components. Events are emitted for various actions (order creation, status changes, etc.) and can trigger webhooks to external systems.

## Error Handling

The application includes a centralized error handling middleware that catches and formats errors consistently. Common error types (validation errors, not found, etc.) are handled gracefully with appropriate HTTP status codes.

## Security Considerations

- JWT-based authentication with secure token handling
- Password hashing with bcrypt
- Input validation with express-validator
- Security headers with helmet
- CORS configuration
- Rate limiting (to be implemented)
- Secure environment variable handling

## Deployment

### Production Setup

1. Set NODE_ENV to 'production'
2. Configure a production MongoDB instance
3. Set up proper logging and monitoring
4. Deploy using a process manager like PM2

```bash
npm install -g pm2
pm2 start src/server.js --name "ecommerce-backend"
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.