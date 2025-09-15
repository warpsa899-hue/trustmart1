const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

class StripeService {
  /**
   * Create a Stripe Connect account for a vendor
   */
  async createConnectAccount(vendorData) {
    try {
      const account = await stripe.accounts.create({
        type: 'express',
        country: 'ZA', // South Africa
        email: vendorData.contactEmail,
        business_type: 'individual', // or 'company'
        individual: {
          email: vendorData.contactEmail,
          first_name: vendorData.name.split(' ')[0],
          last_name: vendorData.name.split(' ').slice(1).join(' ') || 'Vendor',
        },
        business_profile: {
          name: vendorData.name,
          product_description: vendorData.description,
          support_email: vendorData.contactEmail,
          url: process.env.FRONTEND_URL,
        },
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        settings: {
          payouts: {
            schedule: {
              delay_days: 7, // Hold funds for 7 days for escrow
            },
          },
        },
      });

      return account;
    } catch (error) {
      console.error('Error creating Stripe Connect account:', error);
      throw new Error('Failed to create payment account');
    }
  }

  /**
   * Create an account link for onboarding
   */
  async createAccountLink(accountId, refreshUrl, returnUrl) {
    try {
      const accountLink = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: refreshUrl,
        return_url: returnUrl,
        type: 'account_onboarding',
      });

      return accountLink;
    } catch (error) {
      console.error('Error creating account link:', error);
      throw new Error('Failed to create account link');
    }
  }

  /**
   * Create a payment intent with application fee (escrow)
   */
  async createPaymentIntent(amount, currency, vendorAccountId, orderId, metadata = {}) {
    try {
      // Calculate platform fee (8% as mentioned in the requirements)
      const applicationFeeAmount = Math.round(amount * 0.08);

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        application_fee_amount: applicationFeeAmount * 100,
        transfer_data: {
          destination: vendorAccountId,
        },
        metadata: {
          orderId,
          ...metadata,
        },
        capture_method: 'manual', // For escrow, we'll capture later
      });

      return paymentIntent;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error('Failed to create payment');
    }
  }

  /**
   * Capture payment (release escrow when order is delivered)
   */
  async capturePayment(paymentIntentId) {
    try {
      const paymentIntent = await stripe.paymentIntents.capture(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      console.error('Error capturing payment:', error);
      throw new Error('Failed to capture payment');
    }
  }

  /**
   * Cancel payment intent (refund if order is cancelled)
   */
  async cancelPayment(paymentIntentId) {
    try {
      const paymentIntent = await stripe.paymentIntents.cancel(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      console.error('Error cancelling payment:', error);
      throw new Error('Failed to cancel payment');
    }
  }

  /**
   * Create a refund
   */
  async createRefund(paymentIntentId, amount, reason = 'requested_by_customer') {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
        reason,
        reverse_transfer: true, // Reverse the transfer to the vendor
      });

      return refund;
    } catch (error) {
      console.error('Error creating refund:', error);
      throw new Error('Failed to create refund');
    }
  }

  /**
   * Get account status
   */
  async getAccountStatus(accountId) {
    try {
      const account = await stripe.accounts.retrieve(accountId);
      return {
        id: account.id,
        charges_enabled: account.charges_enabled,
        details_submitted: account.details_submitted,
        payouts_enabled: account.payouts_enabled,
        requirements: account.requirements,
      };
    } catch (error) {
      console.error('Error getting account status:', error);
      throw new Error('Failed to get account status');
    }
  }

  /**
   * Create login link for vendor to access Stripe dashboard
   */
  async createLoginLink(accountId) {
    try {
      const link = await stripe.accounts.createLoginLink(accountId);
      return link;
    } catch (error) {
      console.error('Error creating login link:', error);
      throw new Error('Failed to create login link');
    }
  }

  /**
   * Handle webhook events
   */
  async handleWebhook(event) {
    try {
      switch (event.type) {
        case 'account.updated':
          console.log('Account updated:', event.data.object.id);
          // Update vendor account status in database
          break;

        case 'payment_intent.succeeded':
          console.log('Payment succeeded:', event.data.object.id);
          // Update order status
          break;

        case 'payment_intent.payment_failed':
          console.log('Payment failed:', event.data.object.id);
          // Handle payment failure
          break;

        case 'transfer.created':
          console.log('Transfer created:', event.data.object.id);
          // Log transfer for vendor
          break;

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }
    } catch (error) {
      console.error('Error handling webhook:', error);
      throw error;
    }
  }

  /**
   * Convert currency if needed
   */
  convertCurrency(amount, fromCurrency, toCurrency, exchangeRates) {
    if (fromCurrency === toCurrency) return amount;

    // Convert to base currency (ZAR) first, then to target currency
    let amountInZAR = amount;
    if (fromCurrency !== 'ZAR') {
      amountInZAR = amount / exchangeRates[fromCurrency].ZAR;
    }

    if (toCurrency === 'ZAR') {
      return amountInZAR;
    }

    return amountInZAR * exchangeRates.ZAR[toCurrency];
  }

  /**
   * Get supported currencies
   */
  getSupportedCurrencies() {
    return ['zar', 'usd', 'eur'];
  }
}

module.exports = new StripeService();
