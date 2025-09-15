const cron = require('node-cron');
const webhookService = require('../services/webhookService');

const startWebhookRetryJob = () => {
  // Process webhook retries every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    console.log('��� Processing webhook retries...');
    try {
      await webhookService.processRetries();
    } catch (error) {
      console.error('❌ Error in webhook retry cron job:', error);
    }
  });

  console.log('⏰ Webhook retry cron job started (every 5 minutes)');
};

module.exports = {
  startWebhookRetryJob,
};
