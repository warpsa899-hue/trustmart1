const mongoose = require('mongoose');
const Order = require('../models/Order');
const PlatformWallet = require('../models/PlatformWallet');
const VendorWallet = require('../models/VendorWallet');
const Transaction = require('../models/Transaction');
const eventEmitter = require('./eventEmitter');
const logger = require('../utils/logger');

class EscrowService {
  constructor() {
    this.COMMISSION_RATE = 0.08; // 8% platform commission
    this.VENDOR_RATE = 0.92; // 92% to vendor
  }

  /**
   * Calculate escrow breakdown (92% vendor, 8% platform)
   */
  calculateEscrowBreakdown(total, commissionRate = this.COMMISSION_RATE) {
    const commissionAmount = total * commissionRate;
    const vendorAmount = total * (1 - commissionRate);
    
    return {
      total: parseFloat(total.toFixed(2)),
      commissionRate,
      commissionAmount: parseFloat(commissionAmount.toFixed(2)),
      vendorAmount: parseFloat(vendorAmount.toFixed(2)),
      heldAmount: parseFloat(total.toFixed(2))
    };
  }

  /**
   * Check if escrow can be released
   */
  canReleaseEscrow(order) {
    // Allow release if order is delivered and escrow is held
    // Also allow if order status is 'completed' but escrow hasn't been released yet
    const isDelivered = order.status === 'delivered' || order.status === 'completed';
    const escrowHeld = order.escrow?.status === 'held';
    const isPaidEscrow = order.paymentStatus === 'paid_escrow' || order.paymentStatus === 'completed';
    
    return isDelivered && escrowHeld && isPaidEscrow;
  }

  /**
   * Hold payment in escrow (when payment is received)
   */
  async holdPaymentInEscrow(order, paymentData, session = null) {
    try {
      const breakdown = this.calculateEscrowBreakdown(order.total);
      
      // Get or create platform wallet
      const platformWallet = await PlatformWallet.getPlatformWallet();
      
      // Hold the full amount in escrow
      platformWallet.holdEscrow(order.total, 'ZAR', {
        orderId: order._id,
        vendorId: order.vendor,
        paymentReference: paymentData.reference,
        description: `Escrow for order ${order.code}`
      });
      
      await platformWallet.save({ session });
      
      // Update order escrow status
      order.escrow = {
        status: 'held',
        amount: order.total,
        commissionAmount: breakdown.commissionAmount,
        vendorAmount: breakdown.vendorAmount,
        heldAt: new Date(),
        paymentReference: paymentData.reference
      };
      
      order.paymentStatus = 'paid_escrow';
      await order.save({ session });
      
      logger.info(`Escrow held for order ${order.code}: R${order.total}`);
      
      return {
        success: true,
        breakdown,
        escrowId: order._id,
        message: 'Payment held in escrow successfully'
      };
    } catch (error) {
      logger.error(`Error holding payment in escrow: ${error.message}`);
      throw error;
    }
  }

  /**
   * Release escrow funds to vendor (after delivery confirmation)
   */
  async releaseEscrowFunds(order, session = null) {
    try {
      if (!this.canReleaseEscrow(order)) {
        throw new Error('Escrow cannot be released for this order');
      }

      const breakdown = this.calculateEscrowBreakdown(order.total);
      
      // Get platform wallet and vendor wallet
      const platformWallet = await PlatformWallet.getPlatformWallet();
      const vendorWallet = await VendorWallet.findOne({ vendor: order.vendor }) ||
                          await VendorWallet.create({ vendor: order.vendor });

      // Release escrow amount from platform wallet
      platformWallet.releaseEscrow(order.total, 'ZAR', {
        orderId: order._id,
        vendorId: order.vendor,
        description: `Escrow release for order ${order.code}`
      });

      // Add commission to platform wallet
      platformWallet.addCommission(breakdown.commissionAmount, 'ZAR', {
        orderId: order._id,
        vendorId: order.vendor,
        type: 'order_commission'
      });

      await platformWallet.save({ session });

      // Add vendor amount to vendor wallet
      vendorWallet.addFunds(breakdown.vendorAmount, 'ZAR', {
        orderId: order._id,
        type: 'order_payment',
        description: `Payment for order ${order.code} (92% of R${order.total})`
      });

      await vendorWallet.save({ session });

      // Update order escrow status
      order.escrow.status = 'released';
      order.escrow.releasedAt = new Date();
      order.status = 'completed';
      await order.save({ session });

      // Create transaction records
      await Transaction.create([
        {
          type: 'escrow_release',
          amount: breakdown.vendorAmount,
          currency: 'ZAR',
          orderId: order._id,
          vendorId: order.vendor,
          userId: order.buyer,
          description: `Vendor payment for order ${order.code}`,
          status: 'completed',
          metadata: { breakdown }
        },
        {
          type: 'commission',
          amount: breakdown.commissionAmount,
          currency: 'ZAR',
          orderId: order._id,
          vendorId: order.vendor,
          userId: order.buyer,
          description: `Platform commission for order ${order.code}`,
          status: 'completed',
          metadata: { breakdown }
        }
      ], { session });

      // Emit events
      eventEmitter.emitEscrowReleased(order, {
        commission: breakdown.commissionAmount,
        vendorAmount: breakdown.vendorAmount,
        totalReleased: order.total
      });

      logger.info(`Escrow released for order ${order.code}: R${breakdown.vendorAmount} to vendor, R${breakdown.commissionAmount} commission`);
      
      return {
        success: true,
        breakdown,
        vendorAmount: breakdown.vendorAmount,
        commission: breakdown.commissionAmount,
        adminWalletBalance: platformWallet.getAvailableBalance().ZAR,
        vendorWalletBalance: vendorWallet.balance.ZAR,
        message: 'Escrow funds released successfully'
      };
    } catch (error) {
      logger.error(`Error releasing escrow funds: ${error.message}`);
      throw error;
    }
  }

  /**
   * Refund escrow funds to customer (in case of cancellation/dispute)
   */
  async refundEscrowFunds(order, reason = 'Order cancelled', session = null) {
    try {
      if (order.escrow?.status !== 'held') {
        throw new Error('No escrow funds available for refund');
      }

      const platformWallet = await PlatformWallet.getPlatformWallet();
      
      // Release escrow funds (this will be refunded to customer)
      platformWallet.releaseEscrow(order.total, 'ZAR', {
        orderId: order._id,
        description: `Escrow refund for order ${order.code}: ${reason}`
      });

      await platformWallet.save({ session });

      // Update order
      order.escrow.status = 'refunded';
      order.escrow.refundedAt = new Date();
      order.status = 'refunded';
      await order.save({ session });

      // Create refund transaction
      await Transaction.create({
        type: 'refund',
        amount: order.total,
        currency: 'ZAR',
        orderId: order._id,
        userId: order.buyer,
        description: `Refund for order ${order.code}: ${reason}`,
        status: 'completed'
      }, { session });

      logger.info(`Escrow refunded for order ${order.code}: R${order.total}`);
      
      return {
        success: true,
        refundAmount: order.total,
        message: 'Escrow funds refunded successfully'
      };
    } catch (error) {
      logger.error(`Error refunding escrow funds: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get escrow status for an order
   */
  async getEscrowStatus(orderId) {
    try {
      const order = await Order.findById(orderId)
        .populate('vendor', 'displayName')
        .populate('buyer', 'name email');
        
      if (!order) {
        throw new Error('Order not found');
      }

      const breakdown = this.calculateEscrowBreakdown(order.total);
      
      return {
        orderId: order._id,
        orderCode: order.code,
        status: order.status,
        paymentStatus: order.paymentStatus,
        escrow: {
          ...order.escrow?.toObject(),
          breakdown,
          canRelease: this.canReleaseEscrow(order)
        },
        vendor: order.vendor,
        buyer: order.buyer
      };
    } catch (error) {
      logger.error(`Error getting escrow status: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new EscrowService();
