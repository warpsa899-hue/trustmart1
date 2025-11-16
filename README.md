# E-Commerce Platform with Escrow System

A complete e-commerce platform with React frontend and Node.js backend, featuring escrow payment protection, real-time notifications, and admin dashboard.

## Features

### Frontend Features
- **Dark Navy Blue Theme**: Professional dark navy blue design with retractable side navigation
- **Search & Filters**: Search by vendor name, products, or categories with retractable filter funnel
- **Vendor Marketplace**: Browse vendors with ratings and descriptions
- **Product Management**: Full product pages with descriptions, pricing, and reviews
- **Shopping Cart**: Add to cart, manage quantities, and favorites list
- **Secure Checkout**: Multi-step checkout with shipping address and payment options
- **Payment Options**: PayPal, Credit Card, and EFT (Bank Transfer) with escrow protection
- **Order Tracking**: Real-time order updates and delivery confirmation
- **Notifications**: Real-time notifications for order updates and system alerts
- **User Authentication**: Login/register with profile management
- **Admin Dashboard**: Admin interface for managing the platform

### Backend Features
- **RESTful API**: Comprehensive API for all platform operations
- **User Management**: Authentication with JWT tokens and role-based access
- **Vendor System**: Vendor registration and product management
- **Escrow Payment System**: Secure payment holding until delivery confirmation
- **Payment Processing**: Integration with PayPal and Stripe
- **Real-time Notifications**: Socket.io for live updates
- **Webhook Support**: Payment and order status webhooks
- **Admin Controls**: Platform management and analytics

### Key Escrow Features
- **Payment Security**: All payments go to admin wallet initially
- **Delivery Confirmation**: Customers confirm delivery to release payment
- **Automatic Split**: 92% to vendor, 8% platform fee after confirmation
- **Refund Protection**: Secure dispute resolution

## Installation

### Prerequisites
- Node.js 16+ and npm
- MongoDB database
- PayPal Developer Account (for payment processing)
- Stripe Account (for credit card processing)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

4. Create admin user:
```bash
node scripts/createAdmin.js
```

5. Start the server:
```bash
npm start
```

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Update `.env` file with your configuration:
```env
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_PAYPAL_CLIENT_ID=your_paypal_client_id_here
REACT_APP_STRIPE_PUBLIC_KEY=your_stripe_public_key_here
```

4. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3001` and the backend at `http://localhost:3000`.

## Admin Access

### Default Admin Credentials
- **Email**: `adminthapelo@gmail.com`
- **Password**: `Dinkwe@25`

**Note**: Only one admin account is allowed. The system prevents creation of additional admin accounts for security.

## Usage Guide

### For Customers
1. **Register/Login**: Create account or sign in
2. **Browse**: Search vendors and products using the filter system
3. **Shopping**: Add products to cart and favorites
4. **Checkout**: Enter shipping address and select payment method
5. **Payment**: Pay securely with escrow protection
6. **Tracking**: Monitor order status in real-time
7. **Delivery**: Confirm delivery to release payment to vendor

### For Vendors
1. **Register**: Create vendor account
2. **Setup**: Complete vendor profile and verification
3. **Products**: Add products with descriptions and pricing
4. **Orders**: Manage incoming orders
5. **Payments**: Receive payments after delivery confirmation (92% of total)

### For Admins
1. **Login**: Use admin credentials to access dashboard
2. **Management**: Oversee vendors, products, and orders
3. **Analytics**: View platform metrics and revenue
4. **Escrow**: Monitor payment flows and dispute resolution
5. **Fees**: Collect 8% platform fee from each transaction

## API Documentation

The backend includes comprehensive API documentation available at:
`http://localhost:3000/api/v1/api-docs`

### Key Endpoints
- `POST /api/v1/auth/login` - User authentication
- `GET /api/v1/vendors` - List vendors
- `GET /api/v1/products` - List products
- `POST /api/v1/cart` - Add to cart
- `POST /api/v1/orders` - Create order
- `POST /api/v1/orders/:id/confirm-delivery` - Confirm delivery

## Escrow System Flow

1. **Payment**: Customer pays → Money goes to admin escrow wallet
2. **Order**: Order is created and vendor is notified
3. **Processing**: Vendor processes and ships order
4. **Delivery**: Customer receives order
5. **Confirmation**: Customer confirms delivery in the system
6. **Release**: System automatically transfers 92% to vendor, keeps 8% as platform fee

## Real-time Features

- **Order Updates**: Live order status changes
- **Payment Confirmations**: Instant payment notifications
- **Delivery Alerts**: Real-time delivery confirmations
- **Admin Notifications**: Platform-wide alerts
- **Vendor Notifications**: New order alerts

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-based Access**: User, vendor, and admin roles
- **Payment Security**: All payments secured in escrow
- **Data Validation**: Comprehensive input validation
- **Rate Limiting**: API request limiting
- **CORS Protection**: Cross-origin request security
- **Password Hashing**: Secure password storage

## Technology Stack

### Frontend
- React 19.x
- Redux Toolkit for state management
- Material-UI for components
- React Router for navigation
- React Hook Form for forms
- PayPal/Stripe integration
- Socket.io client for real-time updates

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT for authentication
- Socket.io for real-time communication
- PayPal and Stripe APIs
- Bcrypt for password hashing
- Express rate limiting and security

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Submit a pull request

## Support

For support and questions:
- Check the API documentation at `/api/v1/api-docs`
- Review the frontend console for debugging
- Check server logs for backend issues

## License

This project is licensed under the MIT License.

---

**Important Security Notes:**
- Always use HTTPS in production
- Keep environment variables secure
- Regularly update dependencies
- Monitor admin access logs
- Backup your database regularly
- Use strong JWT secrets
