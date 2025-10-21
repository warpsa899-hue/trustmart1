const crypto = require('crypto');
const paystackConfig = require('../config/paystack');
const logger = require('../utils/logger');

/**
 * Verify Paystack webhook signature
 * This ensures the webhook is actually from Paystack
 */
const verifyWebhookSignature = (req, res, next) => {
  try {
    // Skip verification in development for easier testing
    if (process.env.NODE_ENV === 'development') {
      return next();
    }
    
    const signature = req.headers['x-paystack-signature'];
    if (!signature) {
      logger.warn('Paystack webhook signature missing');
      return res.status(401).send('Unauthorized');
    }
    
    const hash = crypto
      .createHmac('sha512', paystackConfig.getKeys().secretKey)
      .update(JSON.stringify(req.body))
      .digest('hex');
    
    if (hash !== signature) {
      logger.warn('Invalid Paystack webhook signature');
      return res.status(401).send('Unauthorized');
    }
    
    next();
  } catch (error) {
    logger.error(`Webhook signature verification error: ${error.message}`);
    return res.status(500).send('Error verifying webhook');
  }
};

module.exports = { verifyWebhookSignature };