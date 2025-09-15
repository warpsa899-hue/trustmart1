const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Product = require('../../src/models/Product');
const jwt = require('jsonwebtoken');

describe('Product Endpoints', () => {
  let authToken;
  let vendorToken;
  let userId;
  let vendorId;

  beforeEach(async () => {
    // Create a regular user
    const user = new User({
      name: 'Test User',
      email: 'user@example.com',
      passwordHash: 'Password123!',
      role: 'user'
    });
    await user.save();
    userId = user._id;
    authToken = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Create a vendor user
    const vendor = new User({
      name: 'Test Vendor',
      email: 'vendor@example.com',
      passwordHash: 'Password123!',
      role: 'vendor'
    });
    await vendor.save();
    vendorId = vendor._id;
    vendorToken = jwt.sign(
      { id: vendor._id, email: vendor.email, role: vendor.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  describe('GET /api/v1/products', () => {
    it('should return an empty list when no products exist', async () => {
      const response = await request(app)
        .get('/api/v1/products')
        .expect(200);

      expect(response.body).toHaveProperty('products');
      expect(Array.isArray(response.body.products)).toBe(true);
      expect(response.body).toHaveProperty('page', 1);
      expect(response.body).toHaveProperty('limit', 25);
    });

    it('should support pagination parameters', async () => {
      const response = await request(app)
        .get('/api/v1/products?page=2&limit=10')
        .expect(200);

      expect(response.body).toHaveProperty('page', 2);
      expect(response.body).toHaveProperty('limit', 10);
    });
  });

  describe('POST /api/v1/products', () => {
    it('should create a product when authenticated as vendor', async () => {
      const productData = {
        title: 'Test Product',
        description: 'A test product',
        price: 99.99,
        category: 'Electronics',
        stockQty: 10
      };

      const response = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(productData)
        .expect(201);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('product');
      expect(response.body.product).toMatchObject(productData);
    });

    it('should return 401 when creating product without auth', async () => {
      const productData = {
        title: 'Test Product',
        price: 99.99
      };

      const response = await request(app)
        .post('/api/v1/products')
        .send(productData)
        .expect(401);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('GET /api/v1/products/:id', () => {
    it('should return 404 for non-existent product (stub)', async () => {
      const response = await request(app)
        .get('/api/v1/products/507f1f77bcf86cd799439011')
        .expect(404);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('not found');
    });
  });

  describe('PUT /api/v1/products/:id', () => {
    it('should update a product when authenticated', async () => {
      const productId = '507f1f77bcf86cd799439011';
      const updateData = {
        title: 'Updated Product',
        price: 149.99
      };

      const response = await request(app)
        .put(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('updated');
    });
  });

  describe('DELETE /api/v1/products/:id', () => {
    it('should delete a product when authenticated', async () => {
      const productId = '507f1f77bcf86cd799439011';

      const response = await request(app)
        .delete(`/api/v1/products/${productId}`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('deleted');
    });
  });
});
