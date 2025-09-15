const axios = require('axios');
const crypto = require('crypto');
const Webhook = require('../models/Webhook');
const WebhookDelivery = require('../models/WebhookDelivery');

class WebhookService {
  constructor() {
    this.maxConcurrentDeliveries = 10;
    this.deliveryQueue = [];
    this.isProcessing = false;
  }

  async triggerWebhook(eventType, eventData, ownerId = null, ownerType = null) {
    try {
      const query = {
        isActive: true,
        events: eventType,
      };

      if (ownerId && ownerType) {
        query.owner = ownerId;
        query.ownerType = ownerType;
      }

      const webhooks = await Webhook.find(query);

      if (webhooks.length === 0) {
        console.log(`No active webhooks found for event: ${eventType}`);
        return;
      }

      const deliveryPromises = webhooks.map((webhook) =>
        this.createWebhookDelivery(webhook, eventType, eventData)
      );

      const deliveries = await Promise.allSettled(deliveryPromises);

      deliveries.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          this.queueDelivery(result.value);
        } else {
          console.error(
            `Failed to create delivery for webhook ${webhooks[index]._id}:`,
            result.reason
          );
        }
      });

      if (!this.isProcessing) {
        this.processDeliveryQueue();
      }

      console.log(`Triggered ${deliveries.length} webhooks for event: ${eventType}`);
    } catch (error) {
      console.error(`Error triggering webhooks for event ${eventType}:`, error);
    }
  }

  async createWebhookDelivery(webhook, eventType, eventData) {
    const eventId = this.generateEventId(eventType, eventData);

    const payload = {
      event: eventType,
      eventId,
      timestamp: new Date().toISOString(),
      data: eventData,
    };

    const delivery = new WebhookDelivery({
      webhook: webhook._id,
      eventType,
      eventId,
      payload,
      maxAttempts: webhook.retryAttempts + 1,
      signature: webhook.generateSignature(payload),
    });

    await delivery.save();
    return delivery;
  }

  generateEventId(eventType, eventData) {
    const timestamp = Date.now();
    const randomBytes = crypto.randomBytes(8).toString('hex');
    const dataHash = crypto
      .createHash('md5')
      .update(JSON.stringify(eventData))
      .digest('hex')
      .substring(0, 8);

    return `${eventType}_${timestamp}_${dataHash}_${randomBytes}`;
  }

  queueDelivery(delivery) {
    this.deliveryQueue.push(delivery);
  }

  async processDeliveryQueue() {
    if (this.isProcessing || this.deliveryQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      while (this.deliveryQueue.length > 0) {
        const batch = this.deliveryQueue.splice(0, this.maxConcurrentDeliveries);

        const deliveryPromises = batch.map((delivery) => this.deliverWebhook(delivery._id));

        await Promise.allSettled(deliveryPromises);
      }
    } catch (error) {
      console.error('Error processing delivery queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  async deliverWebhook(deliveryId) {
    const startTime = Date.now();

    try {
      const delivery = await WebhookDelivery.findById(deliveryId).populate('webhook');

      if (!delivery || !delivery.webhook) {
        console.error(`Delivery or webhook not found: ${deliveryId}`);
        return;
      }

      if (delivery.status !== 'pending') {
        console.log(`Delivery ${deliveryId} is not pending, skipping`);
        return;
      }

      const { webhook } = delivery;

      delivery.attemptCount += 1;
      await delivery.save();

      const headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'ECommerce-Webhook/1.0',
        'X-Webhook-Event': delivery.eventType,
        'X-Webhook-Event-ID': delivery.eventId,
        'X-Webhook-Signature': delivery.signature,
        'X-Webhook-Delivery-ID': delivery._id.toString(),
        ...Object.fromEntries(webhook.headers),
      };

      delivery.requestHeaders = headers;

      const response = await axios({
        method: 'POST',
        url: webhook.url,
        data: delivery.payload,
        headers,
        timeout: webhook.timeout,
        validateStatus: (status) => status >= 200 && status < 300,
        maxRedirects: 0,
      });

      const duration = Date.now() - startTime;

      delivery.markAsDelivered({
        statusCode: response.status,
        headers: response.headers,
        body:
          typeof response.data === 'string'
            ? response.data.substring(0, 1000)
            : JSON.stringify(response.data).substring(0, 1000),
        duration,
      });

      await delivery.save();

      webhook.updateStats(true);
      await webhook.save();

      console.log(`✅ Webhook delivered successfully: ${deliveryId} to ${webhook.url}`);
    } catch (error) {
      const duration = Date.now() - startTime;

      try {
        const delivery = await WebhookDelivery.findById(deliveryId).populate('webhook');

        if (!delivery) return;

        const errorInfo = {
          message: error.message,
          code: error.code || 'UNKNOWN_ERROR',
        };

        let responseInfo = null;
        if (error.response) {
          responseInfo = {
            statusCode: error.response.status,
            headers: error.response.headers,
            body:
              typeof error.response.data === 'string'
                ? error.response.data.substring(0, 1000)
                : JSON.stringify(error.response.data).substring(0, 1000),
            duration,
          };
        }

        if (delivery.attemptCount < delivery.maxAttempts) {
          delivery.scheduleRetry();
          console.log(
            `⚠️ Webhook delivery failed, scheduled retry: ${deliveryId} (attempt ${delivery.attemptCount})`
          );
        } else {
          delivery.markAsFailed(errorInfo, responseInfo);
          console.log(`❌ Webhook delivery failed permanently: ${deliveryId}`);
        }

        await delivery.save();

        if (delivery.webhook) {
          delivery.webhook.updateStats(false);
          await delivery.webhook.save();
        }
      } catch (saveError) {
        console.error(`Error saving delivery failure: ${deliveryId}`, saveError);
      }
    }
  }

  async processRetries() {
    try {
      const now = new Date();
      const retriesToProcess = await WebhookDelivery.find({
        status: 'pending',
        attemptCount: { $gt: 0 },
        nextAttemptAt: { $lte: now },
      }).limit(100);

      console.log(`��� Processing ${retriesToProcess.length} webhook retries`);

      for (const delivery of retriesToProcess) {
        await this.deliverWebhook(delivery._id);
      }
    } catch (error) {
      console.error('Error processing webhook retries:', error);
    }
  }

  verifySignature(payload, signature, secret) {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload, 'utf8')
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }
}

module.exports = new WebhookService();
