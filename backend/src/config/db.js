// src/config/db.js
const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    const error = new Error('MONGO_URI is not set in environment variables');
    console.error('❌ MongoDB Configuration Error:', error.message);
    throw error;
  }

  if (isConnected) {
    console.log('ℹ️ MongoDB already connected, reusing connection');
    return mongoose.connection;
  }

  try {
    console.log('🔗 Connecting to MongoDB...');
    const options = {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      retryWrites: true,
      w: 'majority',
    };

    mongoose.set('strictQuery', true);
    if (process.env.NODE_ENV === 'production') {
      mongoose.set('autoIndex', false);
    }

    const connection = await mongoose.connect(uri, options);
    isConnected = true;

    console.log('✅ MongoDB connected successfully');
    console.log(` Database: ${connection.connection.db.databaseName}`);
    console.log(` Host: ${connection.connection.host}`);

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB disconnected');
      isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
      isConnected = true;
    });

    return connection;
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('💡 Check your MongoDB URI and ensure MongoDB is running');
    throw err;
  }
}

function getConnectionState() {
  return mongoose.connection.readyState; // 1 = connected
}

function isDBConnected() {
  return isConnected;
}

module.exports = {
  connectDB,
  getConnectionState,
  isDBConnected,
};
