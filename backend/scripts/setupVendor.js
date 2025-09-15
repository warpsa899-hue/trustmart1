const mongoose = require('mongoose');
const User = require('../src/models/User');
const Vendor = require('../src/models/Vendor');
const { connectDB } = require('../src/config/db');

async function setupVendor() {
  try {
    await connectDB();
    
    console.log('Setting up vendor user and profile...');
    
    // Check if vendor user exists
    let vendorUser = await User.findOne({ email: 'vendor@example.com' });
    
    if (!vendorUser) {
      console.log('Creating vendor user...');
      vendorUser = new User({
        name: 'Demo Vendor',
        email: 'vendor@example.com',
        passwordHash: 'Password123!',
        role: 'vendor',
        phone: '+27123456789'
      });
      await vendorUser.save();
      console.log('Vendor user created:', vendorUser.email);
    }
    
    // Check if vendor profile exists
    let vendorProfile = await Vendor.findOne({ owner: vendorUser._id });
    
    if (!vendorProfile) {
      console.log('Creating vendor profile...');
      vendorProfile = new Vendor({
        owner: vendorUser._id,
        slug: 'demo-vendor-store',
        displayName: 'Demo Vendor Store',
        description: 'Quality products from our demo vendor',
        contactEmail: vendorUser.email,
        contactPhone: vendorUser.phone,
        status: 'active'
      });
      await vendorProfile.save();
      console.log('Vendor profile created successfully');
    } else {
      console.log('Vendor profile already exists');
    }
    
    console.log('Setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Setup failed:', error);
    process.exit(1);
  }
}

setupVendor();