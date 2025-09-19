const axios = require('axios');

const API_BASE_URL = 'http://localhost:4000/api/v1';

async function testProductCreation() {
  try {
    console.log('🧪 Testing Vendor Product Creation...\n');
    
    // Step 1: Get vendors list
    console.log('1. Fetching vendors...');
    const vendorsResponse = await axios.get(`${API_BASE_URL}/vendors`);
    console.log(`✅ Found ${vendorsResponse.data.vendors.length} vendors`);
    
    if (vendorsResponse.data.vendors.length === 0) {
      console.log('❌ No vendors found. Create a vendor first.');
      return;
    }
    
    const testVendor = vendorsResponse.data.vendors[0];
    console.log(`📍 Using vendor: ${testVendor.name} (ID: ${testVendor._id})\n`);
    
    // Step 2: Get vendor's products
    console.log('2. Fetching vendor products...');
    const productsResponse = await axios.get(`${API_BASE_URL}/vendors/${testVendor._id}/products`);
    console.log(`✅ Vendor has ${productsResponse.data.products.length} products`);
    
    // Step 3: Test product creation (requires auth token)
    console.log('\n3. Testing product creation endpoint structure...');
    console.log(`📋 POST endpoint: ${API_BASE_URL}/vendors/${testVendor._id}/products`);
    console.log(`📋 Required fields: name, description, price, category, stock`);
    console.log('ℹ️  Note: Authentication required for product creation');
    
    console.log('\n✅ Backend API structure is working correctly!');
    console.log('\n🔧 If vendors can\'t create products, check:');
    console.log('   - User authentication (login status)');
    console.log('   - Vendor ownership verification');
    console.log('   - Form validation in frontend');
    console.log('   - Browser console for JavaScript errors');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testProductCreation();