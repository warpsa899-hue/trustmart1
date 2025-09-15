const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Webhook = require('../models/Webhook');
const WebhookDelivery = require('../models/WebhookDelivery');
const eventEmitter = require('../services/eventEmitter');

exports.listWebhooks = async (req, res, next) => {
  try {
    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';

    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const skip = (page - 1) * limit;

    const query = { owner: userId, ownerType: userRole };

    const [webhooks, total] = await Promise.all([
      Webhook.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Webhook.countDocuments(query),
    ]);

    res.json({
      success: true,
      webhooks,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.createWebhook = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';

    const { name, url, events, headers, timeout, retryAttempts } = req.body;

    if (userRole === 'vendor') {
      const vendorEvents = [
        'order.created',
        'order.shipped',
        'order.delivered',
        'order.cancelled',
        'escrow.released',
        'inventory.stock_low',
        'inventory.stock_out',
        'product.created',
        'product.updated',
        'webhook.test',
      ];

      const invalidEvents = events.filter((event) => !vendorEvents.includes(event));
      if (invalidEvents.length > 0) {
        return res.status(400).json({
          message: 'Invalid events for vendor role',
          invalidEvents,
        });
      }
    }

    const webhook = new Webhook({
      owner: userId,
      ownerType: userRole,
      name,
      url,
      events,
      headers: headers || {},
      timeout: timeout || 30000,
      retryAttempts: retryAttempts || 3,
    });

    await webhook.save();

    console.log(`✅ Webhook created: ${webhook.name} (${webhook._id}) for ${events.join(', ')}`);

    res.status(201).json({
      message: 'Webhook created successfully',
      webhook: {
        ...webhook.toJSON(),
        secret: webhook.secret,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getWebhook = async (req, res, next) => {
  try {
    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid webhook ID' });
    }

    const webhook = await Webhook.findOne({
      _id: id,
      owner: userId,
      ownerType: userRole,
    });

    if (!webhook) {
      return res.status(404).json({ message: 'Webhook not found' });
    }

    res.json({
      success: true,
      webhook: {
        ...webhook.toJSON(),
        secret: webhook.secret,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateWebhook = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid webhook ID' });
    }

    const { name, url, events, headers, timeout, retryAttempts, isActive } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (url !== undefined) updateData.url = url;
    if (events !== undefined) updateData.events = events;
    if (headers !== undefined) updateData.headers = headers;
    if (timeout !== undefined) updateData.timeout = timeout;
    if (retryAttempts !== undefined) updateData.retryAttempts = retryAttempts;
    if (isActive !== undefined) updateData.isActive = isActive;

    const webhook = await Webhook.findOneAndUpdate(
      { _id: id, owner: userId, ownerType: userRole },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!webhook) {
      return res.status(404).json({ message: 'Webhook not found' });
    }

    console.log(`��� Webhook updated: ${webhook.name} (${webhook._id})`);

    res.json({
      message: 'Webhook updated successfully',
      webhook,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteWebhook = async (req, res, next) => {
  try {
    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid webhook ID' });
    }

    const webhook = await Webhook.findOneAndDelete({
      _id: id,
      owner: userId,
      ownerType: userRole,
    });

    if (!webhook) {
      return res.status(404).json({ message: 'Webhook not found' });
    }

    console.log(`���️ Webhook deleted: ${webhook.name} (${webhook._id})`);

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

exports.testWebhook = async (req, res, next) => {
  try {
    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid webhook ID' });
    }

    const webhook = await Webhook.findOne({
      _id: id,
      owner: userId,
      ownerType: userRole,
    });

    if (!webhook) {
      return res.status(404).json({ message: 'Webhook not found' });
    }

    const testEventData = {
      test: true,
      webhook: {
        id: webhook._id,
        name: webhook.name,
      },
      timestamp: new Date().toISOString(),
      message: 'This is a test webhook delivery from your e-commerce platform',
      userId,
      userRole,
    };

    console.log(`��� Testing webhook: ${webhook.name} (${webhook._id}) -> ${webhook.url}`);

    eventEmitter.emitWebhookTest(testEventData);

    res.json({
      message: 'Test webhook triggered successfully',
      testData: testEventData,
      webhook: {
        id: webhook._id,
        name: webhook.name,
        url: webhook.url,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getWebhookDeliveries = async (req, res, next) => {
  try {
    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid webhook ID' });
    }

    const webhook = await Webhook.findOne({
      _id: id,
      owner: userId,
      ownerType: userRole,
    });

    if (!webhook) {
      return res.status(404).json({ message: 'Webhook not found' });
    }

    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const skip = (page - 1) * limit;

    const { status, eventType } = req.query;
    const filter = { webhook: id };

    if (status) filter.status = status;
    if (eventType) filter.eventType = eventType;

    const [deliveries, total] = await Promise.all([
      WebhookDelivery.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      WebhookDelivery.countDocuments(filter),
    ]);

    res.json({
      success: true,
      deliveries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

exports.regenerateSecret = async (req, res, next) => {
  try {
    const userId = req.user?.id || 'mock-user-id';
    const userRole = req.user?.role || 'admin';
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid webhook ID' });
    }

    const crypto = require('crypto');
    const newSecret = crypto.randomBytes(32).toString('hex');

    const webhook = await Webhook.findOneAndUpdate(
      { _id: id, owner: userId, ownerType: userRole },
      { $set: { secret: newSecret } },
      { new: true }
    );

    if (!webhook) {
      return res.status(404).json({ message: 'Webhook not found' });
    }

    console.log(`��� Webhook secret regenerated: ${webhook.name} (${webhook._id})`);

    res.json({
      message: 'Webhook secret regenerated successfully',
      secret: newSecret,
    });
  } catch (err) {
    next(err);
  }
};

exports.receive = async (req, res) => {
  // log minimal info and return 200
  console.info('[webhook] received', {
    headers: req.headers,
    body: req.body && (Array.isArray(req.body) ? '[array]' : '[object]'),
  });
  return res.status(200).json({ message: 'Webhook received (stub)' });
};
