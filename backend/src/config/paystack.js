/**
 * Paystack Configuration
 * This file contains configuration for Paystack payment gateway
 */

const paystackConfig = {
  // Test keys (do not use in production)
  test: {
    secretKey: process.env.PAYSTACK_TEST_SECRET_KEY || 'sk_test_984f0886513ce724b0b757c1a63786cb4a6ac938',
    publicKey: process.env.PAYSTACK_TEST_PUBLIC_KEY || 'pk_test_a569f15018363e2b2d82e7a0b81a5f650e754628',
    callbackUrl: process.env.PAYSTACK_TEST_CALLBACK_URL || 'https://example.com',
    webhookUrl: process.env.PAYSTACK_TEST_WEBHOOK_URL || 'https://example.com',
  },
  
  // Production keys (to be added when going live)
  production: {
    secretKey: process.env.PAYSTACK_LIVE_SECRET_KEY || '',
    publicKey: process.env.PAYSTACK_LIVE_PUBLIC_KEY || '',
    callbackUrl: process.env.PAYSTACK_LIVE_CALLBACK_URL || '',
    webhookUrl: process.env.PAYSTACK_LIVE_WEBHOOK_URL || '',
  },
  
  // Base URLs
  baseUrl: 'https://api.paystack.co',
  
  // Endpoints
  endpoints: {
    initializeTransaction: '/transaction/initialize',
    verifyTransaction: '/transaction/verify',
    listTransactions: '/transaction',
    fetchTransaction: '/transaction',
    chargeAuthorization: '/transaction/charge_authorization',
    createTransferRecipient: '/transferrecipient',
    initiateTransfer: '/transfer',
  },
  
  // Get the appropriate keys based on environment
  getKeys: function() {
    return process.env.NODE_ENV === 'production' ? this.production : this.test;
  }
};

module.exports = paystackConfig;