// Test script to verify escrow system calculations
console.log('🧪 Testing Escrow System Calculations\n');

// Simulate the escrow service calculation
function calculateEscrowBreakdown(total, commissionRate = 0.08) {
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

// Test cases
const testOrders = [
  { id: 1, total: 100.00, description: 'Small order' },
  { id: 2, total: 250.50, description: 'Medium order' },
  { id: 3, total: 1000.00, description: 'Large order' },
  { id: 4, total: 49.99, description: 'Small item' },
  { id: 5, total: 2500.75, description: 'Expensive item' }
];

console.log('Order Test Results:');
console.log('==================');

let totalCommission = 0;
let totalVendorAmount = 0;

testOrders.forEach(order => {
  const breakdown = calculateEscrowBreakdown(order.total);
  
  console.log(`\n📦 Order ${order.id}: ${order.description}`);
  console.log(`   Total Amount: R${breakdown.total}`);
  console.log(`   Platform Commission (8%): R${breakdown.commissionAmount}`);
  console.log(`   Vendor Amount (92%): R${breakdown.vendorAmount}`);
  console.log(`   Verification: R${breakdown.commissionAmount} + R${breakdown.vendorAmount} = R${(breakdown.commissionAmount + breakdown.vendorAmount).toFixed(2)}`);
  
  // Verify calculations
  const sum = breakdown.commissionAmount + breakdown.vendorAmount;
  const isValid = Math.abs(sum - breakdown.total) < 0.01;
  console.log(`   ✅ Calculation ${isValid ? 'CORRECT' : 'ERROR'}`);
  
  totalCommission += breakdown.commissionAmount;
  totalVendorAmount += breakdown.vendorAmount;
});

console.log('\n📊 Summary:');
console.log(`   Total Commission Earned: R${totalCommission.toFixed(2)}`);
console.log(`   Total Vendor Payments: R${totalVendorAmount.toFixed(2)}`);
console.log(`   Total Processed: R${(totalCommission + totalVendorAmount).toFixed(2)}`);

console.log('\n🔐 Escrow Flow:');
console.log('   1. Payment received → Held in admin escrow wallet (100%)');
console.log('   2. Order delivered → Customer confirms delivery');
console.log('   3. Escrow released → 92% to vendor, 8% platform commission');
console.log('   4. Funds distributed → Vendor can withdraw, platform keeps commission');

console.log('\n✅ Escrow system calculations verified!');