// scripts/createAdminVendor.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Vendor = require('../src/models/Vendor');

async function createAdminVendor() {
  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Create vendor for admin user
    const adminVendor = new Vendor({
      name: 'Admin Test Store',
      description: 'Test store for admin user to test product listing',
      contactEmail: 'admin@gmail.com',
      contactPhone: '1234567890',
      ownerId: '68cdc8c3056a42429e225700', // Admin user ID
      status: 'active'
    });

    await adminVendor.save();
    console.log('Admin vendor created successfully:', adminVendor);

  } catch (error) {
    console.error('Error creating admin vendor:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

createAdminVendor();