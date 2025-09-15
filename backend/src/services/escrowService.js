exports.releaseEscrowFunds = async (order, session = null) => ({
  success: true,
  commission: order.total * 0.08,
  vendorAmount: order.total * 0.92,
  adminWalletBalance: 1000,
  vendorWalletBalance: 5000,
});

exports.calculateEscrowBreakdown = (total, commissionRate = 0.08) => ({
  total,
  commissionRate,
  commissionAmount: total * commissionRate,
  vendorAmount: total * (1 - commissionRate),
  heldAmount: total,
});

exports.canReleaseEscrow = (order) =>
  order.status === 'delivered' && order.escrow?.status === 'held';
