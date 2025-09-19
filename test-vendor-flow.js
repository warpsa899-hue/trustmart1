const axios = require('axios');

const API_BASE_URL = 'http://localhost:4000/api/v1';

async function testVendorProductFlow() {
  try {
    console.log('🧪 Testing Complete Vendor Product Creation Flow...\n');
    
    // Test data
    const testUser = {
      name: 'Test Vendor User',
      email: `test-${Date.now()}@example.com`,
      password: 'testpassword123'
    };
    
    const testVendorData = {
      name: `Test Vendor Store ${Date.now()}`,
      description: 'A test vendor store for product creation',
      contactEmail: testUser.email,
      contactPhone: '+27123456789'
    };
    
    const testProductData = {
      name: 'Test Product',
      description: 'A test product for the vendor',
      price: 99.99,
      category: 'Electronics',
      stock: 10,
      images: 'https://via.placeholder.com/300x300.png'
    };
    
    let userToken = null;
    let vendorId = null;
    
    // Step 1: Register a new user
    console.log('1. 📝 Registering test user...');
    try {
      const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
      userToken = registerResponse.data.token;
      console.log(`✅ User registered successfully! Token: ${userToken ? 'Present' : 'Missing'}`);
    } catch (error) {
      if (error.response?.status === 400 && error.response.data.message?.includes('User already exists')) {
        console.log('ℹ️  User exists, trying to login...');
        const loginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
          email: testUser.email,
          password: testUser.password
        });
        userToken = loginResponse.data.token;
        console.log(`✅ User logged in successfully!`);
      } else {
        throw error;
      }
    }
    
    if (!userToken) {
      throw new Error('No authentication token received');
    }
    
    // Step 2: Create a vendor account
    console.log('\n2. 🏪 Creating vendor account...');
    const vendorResponse = await axios.post(`${API_BASE_URL}/vendors`, testVendorData, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    
    vendorId = vendorResponse.data.vendor._id;
    console.log(`✅ Vendor created successfully! ID: ${vendorId}`);
    
    // Step 3: Try to create a product for the vendor
    console.log('\n3. 📦 Creating product for vendor...');
    const productResponse = await axios.post(
      `${API_BASE_URL}/vendors/${vendorId}/products`, 
      testProductData,
      {
        headers: { 'Authorization': `Bearer ${userToken}` }
      }
    );
    
    console.log(`✅ Product created successfully!`);
    const productId = productResponse.data.product._id || productResponse.data.product.id;
    console.log(`   Product ID: ${productId}`);
    console.log(`   Product Name: ${productResponse.data.product.name}`);
    console.log(`   Product Price: $${productResponse.data.product.price}`);
    console.log(`   Product Stock: ${productResponse.data.product.stock}`);
    
    // Step 4: Verify the product was created
    console.log('\n4. 🔍 Verifying product creation...');
    const productsListResponse = await axios.get(`${API_BASE_URL}/vendors/${vendorId}/products`);
    
    console.log(`✅ Vendor now has ${productsListResponse.data.products.length} products`);
    
    // Step 5: Test product update
    console.log('\n5. ✏️ Testing product update...');
    const updatedProductData = {
      ...testProductData,
      name: 'Updated Test Product',
      price: 149.99,
      stock: 15
    };
    
    const updateResponse = await axios.put(
      `${API_BASE_URL}/vendors/${vendorId}/products/${productId}`,
      updatedProductData,
      {
        headers: { 'Authorization': `Bearer ${userToken}` }
      }
    );
    
    console.log(`✅ Product updated successfully!`);
    console.log(`   New Name: ${updateResponse.data.product.name}`);
    console.log(`   New Price: $${updateResponse.data.product.price}`);
    
    console.log('\n🎉 ALL TESTS PASSED! Vendor product CRUD is working perfectly!');
    console.log('\nIf the frontend still has issues, check:');
    console.log('   - Browser console for JavaScript errors');
    console.log('   - Network tab in dev tools for failed requests');
    console.log('   - User authentication state in the frontend');
    console.log('   - Form validation and data formatting');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response:', JSON.stringify(error.response.data, null, 2));
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ Cannot connect to backend server. Make sure it\'s running on port 4000');
    }
  }
}

testVendorProductFlow();