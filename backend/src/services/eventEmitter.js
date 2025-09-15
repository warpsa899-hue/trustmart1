const EventEmitter = require('events');
const webhookService = require('./webhookService');

class ECommerceEventEmitter extends EventEmitter {
  constructor() {
    super();
    this.setupWebhookListeners();
  }

  setupWebhookListeners() {
    this.on('order:created', (orderData) => {
      console.log('��� Event: Order Created -', orderData.orderId);
      webhookService.triggerWebhook('order.created', orderData);
    });

    this.on('order:paid', (orderData) => {
      console.log('��� Event: Order Paid -', orderData.orderId);
      webhookService.triggerWebhook('order.paid', orderData);
    });

    this.on('order:shipped', (orderData) => {
      console.log('��� Event: Order Shipped -', orderData.orderId);
      webhookService.triggerWebhook('order.shipped', orderData, orderData.vendor.owner, 'vendor');
    });

    this.on('order:delivered', (orderData) => {
      console.log('��� Event: Order Delivered -', orderData.orderId);
      webhookService.triggerWebhook('order.delivered', orderData);
    });

    this.on('order:cancelled', (orderData) => {
      console.log('��� Event: Order Cancelled -', orderData.orderId);
      webhookService.triggerWebhook('order.cancelled', orderData);
    });

    this.on('escrow:released', (escrowData) => {
      console.log('��� Event: Escrow Released -', escrowData.orderId);
      webhookService.triggerWebhook('escrow.released', escrowData);
    });

    this.on('payment:confirmed', (paymentData) => {
      console.log('��� Event: Payment Confirmed -', paymentData.orderId);
      webhookService.triggerWebhook('payment.confirmed', paymentData);
    });

    this.on('inventory:stock_low', (inventoryData) => {
      console.log('��� Event: Stock Low -', inventoryData.productId);
      webhookService.triggerWebhook(
        'inventory.stock_low',
        inventoryData,
        inventoryData.vendor.owner,
        'vendor'
      );
    });

    this.on('inventory:stock_out', (inventoryData) => {
      console.log('��� Event: Stock Out -', inventoryData.productId);
      webhookService.triggerWebhook(
        'inventory.stock_out',
        inventoryData,
        inventoryData.vendor.owner,
        'vendor'
      );
    });

    this.on('user:registered', (userData) => {
      console.log('��� Event: User Registered -', userData.userId);
      webhookService.triggerWebhook('user.registered', userData);
    });

    this.on('product:created', (productData) => {
      console.log('��� Event: Product Created -', productData.productId);
      webhookService.triggerWebhook(
        'product.created',
        productData,
        productData.vendor.owner,
        'vendor'
      );
    });

    this.on('webhook:test', (testData) => {
      console.log('��� Event: Webhook Test -', testData.webhook?.id);
      webhookService.triggerWebhook('webhook.test', testData, testData.userId, testData.userRole);
    });
  }

  emitOrderCreated(order) {
    this.emit('order:created', {
      orderId: order._id,
      orderCode: order.code,
      buyer: order.buyer,
      vendor: order.vendor,
      total: order.total,
      status: order.status,
      items: order.items,
      createdAt: order.createdAt,
    });
  }

  emitOrderStatusChanged(order, oldStatus, newStatus) {
    const eventData = {
      orderId: order._id,
      orderCode: order.code,
      buyer: order.buyer,
      vendor: order.vendor,
      oldStatus,
      newStatus,
      total: order.total,
      updatedAt: new Date(),
    };

    this.emit(`order:${newStatus}`, eventData);
  }

  emitEscrowReleased(order, escrowDetails) {
    this.emit('escrow:released', {
      orderId: order._id,
      orderCode: order.code,
      buyer: order.buyer,
      vendor: order.vendor,
      total: order.total,
      commission: escrowDetails.commission,
      vendorAmount: escrowDetails.vendorAmount,
      releasedAt: new Date(),
    });
  }

  emitStockAlert(product, alertType) {
    const eventData = {
      productId: product._id,
      title: product.title,
      sku: product.sku,
      stockQty: product.stockQty,
      vendor: product.vendor,
      alertedAt: new Date(),
    };

    this.emit(`inventory:${alertType}`, eventData);
  }

  emitUserRegistered(user) {
    this.emit('user:registered', {
      userId: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      registeredAt: user.createdAt,
    });
  }

  emitProductEvent(product, eventType) {
    const eventData = {
      productId: product._id,
      title: product.title,
      price: product.price,
      category: product.category,
      stockQty: product.stockQty,
      status: product.status,
      vendor: product.vendor,
      updatedAt: new Date(),
    };

    this.emit(`product:${eventType}`, eventData);
  }

  emitWebhookTest(testData) {
    this.emit('webhook:test', testData);
  }
}

module.exports = new ECommerceEventEmitter();
