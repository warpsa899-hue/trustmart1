const mongoose = require('mongoose');
const eventEmitter = require('./src/services/eventEmitter');

async function testOrder() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('‚úÖ Connected to MongoDB');
    
    // Emit order event
    eventEmitter.emitOrderCreated({
      _id: new mongoose.Types.ObjectId(),
      code: 'ORD-TEST-SCRIPT-001',
      buyer: new mongoose.Types.ObjectId(),
      vendor: { owner: new mongoose.Types.ObjectId() },
      total: 399.99,
      status: 'paid_escrow',
      items: [{title: 'Test Script Product', qty: 1, price: 399.99}],
      createdAt: new Date()
    });
    
    console.log('Ì¥• Order event emitted successfully!');
    
    // Wait a moment for delivery
    setTimeout(() => {
      mongoose.connection.close();
      process.exit(0);
    }, 3000);
    
  } catch (error) {
    console.error('‚ùå Error:', error.message);
    process.exit(1);
  }
}

testOrder();
