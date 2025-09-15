const VendorWallet = require('../models/VendorWallet');
const Vendor = require('../models/Vendor');
const stripeService = require('../services/stripeService');

// Get vendor wallet details
exports.getWallet = async (req, res) => {
  try {
    const { vendorId } = req.params;

    // Verify vendor ownership
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    if (vendor.ownerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const wallet = await VendorWallet.getVendorWallet(vendorId);

    res.json({
      wallet: {
        vendorId: wallet.vendorId,
        availableBalance: wallet.availableBalance,
        pendingBalance: wallet.pendingBalance,
        totalEarnings: wallet.totalEarnings,
        totalWithdrawn: wallet.totalWithdrawn,
        totalBalance: wallet.getTotalBalance(),
        availableForPayout: wallet.getAvailableForPayout(),
        payoutSettings: wallet.payoutSettings,
        stripeAccountStatus: wallet.stripeAccountStatus,
        stats: wallet.stats,
        recentTransactions: wallet.transactions
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 20),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get vendor wallet by user (find vendor first)
exports.getMyWallet = async (req, res) => {
  try {
    // Find vendor owned by current user
    const vendor = await Vendor.findOne({ ownerId: req.user.id });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor account not found' });
    }

    const wallet = await VendorWallet.getVendorWallet(vendor._id);

    res.json({
      wallet: {
        vendorId: wallet.vendorId,
        availableBalance: wallet.availableBalance,
        pendingBalance: wallet.pendingBalance,
        totalEarnings: wallet.totalEarnings,
        totalWithdrawn: wallet.totalWithdrawn,
        totalBalance: wallet.getTotalBalance(),
        availableForPayout: wallet.getAvailableForPayout(),
        payoutSettings: wallet.payoutSettings,
        stripeAccountStatus: wallet.stripeAccountStatus,
        stats: wallet.stats,
        recentTransactions: wallet.transactions
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 20),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Request payout
exports.requestPayout = async (req, res) => {
  try {
    const { amount, currency = 'ZAR' } = req.body;

    // Find vendor owned by current user
    const vendor = await Vendor.findOne({ ownerId: req.user.id });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor account not found' });
    }

    const wallet = await VendorWallet.getVendorWallet(vendor._id);

    // Validate payout amount
    const availableAmount = wallet.availableBalance[currency] || 0;
    const minPayout = wallet.payoutSettings.minimumPayout || 100;

    if (amount < minPayout) {
      return res.status(400).json({
        message: `Minimum payout amount is ${minPayout} ${currency}`,
      });
    }

    if (amount > availableAmount) {
      return res.status(400).json({
        message: 'Insufficient balance for payout',
      });
    }

    // Check if vendor has Stripe account
    if (!vendor.stripeAccountId) {
      return res.status(400).json({
        message: 'Stripe account not connected. Please connect your bank account first.',
      });
    }

    // Process payout through Stripe
    try {
      const transfer = await stripeService.createTransfer({
        amount: amount * 100, // Convert to cents
        currency: currency.toLowerCase(),
        destination: vendor.stripeAccountId,
        description: `Payout to ${vendor.name}`,
        metadata: {
          vendorId: vendor._id.toString(),
          walletId: wallet._id.toString(),
        },
      });

      // Record payout transaction
      wallet.processPayout(amount, currency, {
        stripeTransferId: transfer.id,
        description: `Payout to bank account via Stripe`,
      });

      await wallet.save();

      res.json({
        message: 'Payout requested successfully',
        payout: {
          amount,
          currency,
          transferId: transfer.id,
          status: 'pending',
          estimatedArrival: 'Within 2-3 business days',
        },
      });
    } catch (stripeError) {
      console.error('Stripe payout error:', stripeError);
      res.status(400).json({
        message: 'Failed to process payout through Stripe',
        error: stripeError.message,
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update payout settings
exports.updatePayoutSettings = async (req, res) => {
  try {
    const { minimumPayout, autoPayoutEnabled, payoutSchedule } = req.body;

    // Find vendor owned by current user
    const vendor = await Vendor.findOne({ ownerId: req.user.id });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor account not found' });
    }

    const wallet = await VendorWallet.getVendorWallet(vendor._id);

    // Update settings
    if (minimumPayout !== undefined) {
      wallet.payoutSettings.minimumPayout = Math.max(50, minimumPayout); // Minimum R50
    }
    if (autoPayoutEnabled !== undefined) {
      wallet.payoutSettings.autoPayoutEnabled = autoPayoutEnabled;
    }
    if (payoutSchedule !== undefined) {
      wallet.payoutSettings.payoutSchedule = payoutSchedule;
    }

    await wallet.save();

    res.json({
      message: 'Payout settings updated successfully',
      payoutSettings: wallet.payoutSettings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Stripe account status and onboarding link
exports.getStripeAccountStatus = async (req, res) => {
  try {
    // Find vendor owned by current user
    const vendor = await Vendor.findOne({ ownerId: req.user.id });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor account not found' });
    }

    let stripeAccount = null;
    let onboardingLink = null;

    if (vendor.stripeAccountId) {
      try {
        stripeAccount = await stripeService.getAccountStatus(vendor.stripeAccountId);
      } catch (stripeError) {
        console.error('Error fetching Stripe account:', stripeError);
      }
    } else {
      // Create Stripe Connect account if not exists
      try {
        stripeAccount = await stripeService.createConnectAccount({
          name: vendor.name,
          description: vendor.description,
          contactEmail: vendor.contactEmail,
        });

        vendor.stripeAccountId = stripeAccount.id;
        await vendor.save();
      } catch (stripeError) {
        console.error('Error creating Stripe account:', stripeError);
        return res.status(400).json({
          message: 'Failed to create Stripe account',
          error: stripeError.message,
        });
      }
    }

    // Generate onboarding link if account needs setup
    if (stripeAccount && (!stripeAccount.charges_enabled || !stripeAccount.details_submitted)) {
      try {
        onboardingLink = await stripeService.createAccountLink({
          account: vendor.stripeAccountId,
          refresh_url: `${process.env.FRONTEND_URL}/vendor-dashboard?tab=2`,
          return_url: `${process.env.FRONTEND_URL}/vendor-dashboard?tab=2&setup=complete`,
          type: 'account_onboarding',
        });
      } catch (stripeError) {
        console.error('Error creating account link:', stripeError);
      }
    }

    res.json({
      stripeAccount: {
        id: stripeAccount?.id,
        charges_enabled: stripeAccount?.charges_enabled || false,
        details_submitted: stripeAccount?.details_submitted || false,
        payouts_enabled: stripeAccount?.payouts_enabled || false,
        requirements: stripeAccount?.requirements || {},
      },
      onboardingLink: onboardingLink?.url,
      needsOnboarding: !stripeAccount?.charges_enabled || !stripeAccount?.details_submitted,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get transaction history with pagination
exports.getTransactionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20, type = '', status = '' } = req.query;

    // Find vendor owned by current user
    const vendor = await Vendor.findOne({ ownerId: req.user.id });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor account not found' });
    }

    const wallet = await VendorWallet.getVendorWallet(vendor._id);

    let transactions = [...wallet.transactions];

    // Filter by type
    if (type) {
      transactions = transactions.filter((t) => t.type === type);
    }

    // Filter by status
    if (status) {
      transactions = transactions.filter((t) => t.status === status);
    }

    // Sort by date (newest first)
    transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedTransactions = transactions.slice(startIndex, endIndex);

    res.json({
      transactions: paginatedTransactions,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(transactions.length / parseInt(limit)),
        totalTransactions: transactions.length,
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Admin function to manually add balance (for testing)
exports.addTestBalance = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { vendorId } = req.params;
    const { amount, currency = 'ZAR', type = 'adjustment' } = req.body;

    const wallet = await VendorWallet.getVendorWallet(vendorId);

    // Add to available balance
    wallet.availableBalance[currency] = (wallet.availableBalance[currency] || 0) + amount;
    wallet.totalEarnings[currency] = (wallet.totalEarnings[currency] || 0) + amount;

    wallet.addTransaction({
      type,
      amount,
      currency,
      description: `Admin adjustment: ${amount} ${currency}`,
      status: 'completed',
    });

    await wallet.save();

    res.json({
      message: 'Balance added successfully',
      newBalance: wallet.availableBalance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
