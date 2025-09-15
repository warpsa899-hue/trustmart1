const mongoose = require('mongoose');
const Product = require('../src/models/Product');
const Vendor = require('../src/models/Vendor');
const { connectDB } = require('../src/config/db');

async function createSampleProducts() {
  try {
    await connectDB();
    
    console.log('Creating sample products...');
    
    const vendor = await Vendor.findOne({ slug: 'demo-vendor-store' });
    
    if (!vendor) {
      console.log('Vendor not found. Please run setupVendor.js first.');
      process.exit(1);
    }
    
    const sampleProducts = [
      {
        title: 'Premium LV Sweater',
        description: 'High quality luxury sweater from Louis Vuitton',
        price: 4590,
        category: 'Fashion',
        images: ['https://example.com/lv-sweater.jpg'],
        stockQty: 56,
        vendor: vendor._id,
        status: 'active',
        sku: 'LV-SWEAT-001'
      },
      {
        title: 'Wireless Noise-Cancelling Headphones',
        description: 'Premium headphones with active noise cancellation',
        price: 2999,
        category: 'Electronics',
        images: ['https://example.com/headphones.jpg'],
        stockQty: 25,
        vendor: vendor._id,
        status: 'active',
        sku: 'AUDIO-HP-001'
      },
      {
        title: 'Professional Steel Hammer',
        description: 'Heavy-duty hammer for professional construction use',
        price: 299,
        category: 'Tools',
        images: ['https://example.com/hammer.jpg'],
        stockQty: 120,
        vendor: vendor._id,
        status: 'active',
        sku: 'TOOL-HAM-001'
      }
    ];
    
    // Clear existing products from this vendor
    await Product.deleteMany({ vendor: vendor._id });
    
    // Create new products
    const products = await Product.create(sampleProducts);
    
    console.log('Created sample products:');
    products.forEach(product => {
      console.log(`- ${product.title} (R${product.price}) - ID: ${product._id}`);
    });
    
    console.log('Sample products created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Failed to create products:', error);
    process.exit(1);
  }
}

createSampleProducts();