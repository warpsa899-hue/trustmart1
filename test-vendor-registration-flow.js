const axios = require('axios');

const API_BASE_URL = 'http://localhost:4000/api/v1';

async function testVendorRegistrationFlow() {
  try {
    console.log('🧪 Testing Vendor Registration and Dashboard Access Flow...\n');
    
    // Test data
    const testUser = {
      name: 'Dashboard Test User',
      email: `dashboard-test-${Date.now()}@example.com`,
      password: 'testpassword123'
    };
    
    const testVendorData = {
      name: `Dashboard Test Vendor ${Date.now()}`,
      description: 'A test vendor for dashboard access verification',
      contactEmail: testUser.email,
      contactPhone: '+27123456789'
    };
    
    let userToken = null;
    let userId = null;
    let vendorId = null;
    
    // Step 1: Register a new user
    console.log('1. 📝 Registering test user...');
    const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
    userToken = registerResponse.data.token;
    userId = registerResponse.data.user.id;
    console.log(`✅ User registered! ID: ${userId}`);
    
    // Step 2: Create a vendor account
    console.log('\n2. 🏪 Creating vendor account...');
    const vendorResponse = await axios.post(`${API_BASE_URL}/vendors`, testVendorData, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    
    vendorId = vendorResponse.data.vendor._id;
    const vendorOwnerId = vendorResponse.data.vendor.ownerId;
    console.log(`✅ Vendor created! ID: ${vendorId}, Owner ID: ${vendorOwnerId}`);
    console.log(`🔍 User ID vs Owner ID: ${userId} === ${vendorOwnerId} ? ${userId === vendorOwnerId}`);
    
    // Step 3: Simulate what the dashboard does - fetch vendors and find the user's vendor
    console.log('\n3. 🎯 Testing vendor dashboard lookup...');
    const dashboardVendorResponse = await axios.get(`${API_BASE_URL}/vendors`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    
    const userVendor = dashboardVendorResponse.data.vendors?.find(v => 
      v.ownerId === userId || 
      v.ownerId === userId?.toString() || 
      v.ownerId?.toString() === userId?.toString()
    );
    
    if (userVendor) {
      console.log(`✅ Dashboard can find user's vendor: ${userVendor.name}`);
      console.log(`   Vendor ID: ${userVendor._id}`);
      console.log(`   Owner ID: ${userVendor.ownerId}`);
      
      // Step 4: Test fetching vendor's products (empty for new vendor)
      console.log('\n4. 📦 Testing vendor products fetch...');
      const productsResponse = await axios.get(`${API_BASE_URL}/vendors/${userVendor._id}/products`, {
        headers: { 'Authorization': `Bearer ${userToken}` }
      });
      
      console.log(`✅ Products fetched: ${productsResponse.data.products.length} products`);
      
    } else {
      console.log(`❌ Dashboard cannot find user's vendor!`);
      console.log(`Available vendors for comparison:`);
      dashboardVendorResponse.data.vendors?.forEach(v => {
        console.log(`   - Vendor: ${v.name}, OwnerID: ${v.ownerId} (type: ${typeof v.ownerId})`);
      });
      console.log(`User ID: ${userId} (type: ${typeof userId})`);
    }
    
    console.log('\n🎉 Vendor Registration Flow Test Complete!');
    console.log('\n📋 Frontend Flow Summary:');
    console.log('   1. User fills vendor registration form');
    console.log('   2. POST /vendors creates vendor account');
    console.log('   3. Success page shows with redirect to /vendor-dashboard');
    console.log('   4. Dashboard page fetches /vendors and finds user\'s vendor');
    console.log('   5. Dashboard loads with vendor data');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testVendorRegistrationFlow();