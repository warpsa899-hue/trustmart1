// scripts/createAdmin.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');

// Admin credentials as specified
const ADMIN_EMAIL = 'mlalakota2@gmail.com';
const ADMIN_PASSWORD = 'Dinkwe@25';
const ADMIN_NAME = 'System Administrator';

async function createAdminUser() {
  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    console.log('MongoDB URI:', process.env.MONGO_URI ? 'Found in environment' : 'Not found, using default');
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });
    if (existingAdmin) {
      console.log('Admin user already exists:', ADMIN_EMAIL);
      
      // Update existing admin to ensure correct role and password
      existingAdmin.role = 'admin';
      existingAdmin.passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
      existingAdmin.name = ADMIN_NAME;
      existingAdmin.isActive = true;
      
      await existingAdmin.save();
      console.log('Admin user updated successfully');
    } else {
      // Create new admin user
      const adminUser = new User({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        passwordHash: ADMIN_PASSWORD, // Will be hashed by the pre-save hook
        role: 'admin',
        isActive: true,
        walletBalance: 0
      });

      await adminUser.save();
      console.log('Admin user created successfully:', ADMIN_EMAIL);
    }

    // Ensure no other admin users exist (restriction: only one admin)
    const adminCount = await User.countDocuments({ role: 'admin' });
    console.log(`Total admin users: ${adminCount}`);

    if (adminCount > 1) {
      console.log('WARNING: Multiple admin users detected. Removing extra admin privileges...');
      
      // Keep only the specified admin
      await User.updateMany(
        { 
          role: 'admin', 
          email: { $ne: ADMIN_EMAIL } 
        },
        { 
          $set: { role: 'user' } 
        }
      );
      
      console.log('Extra admin privileges removed. Only the specified admin remains.');
    }

    console.log('Admin setup completed successfully');
    
  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

// Run the script
createAdminUser();
