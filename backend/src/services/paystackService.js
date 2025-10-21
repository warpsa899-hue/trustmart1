/**
 * Paystack Payment Service
 * Handles all interactions with the Paystack API
 */

const axios = require('axios');
const paystackConfig = require('../config/paystack');

class PaystackService {
  constructor() {
    this.config = paystackConfig;
    this.keys = this.config.getKeys();
    this.baseUrl = this.config.baseUrl;
    this.http = axios.create({
      baseURL: this.baseUrl,
      headers: {
        Authorization: `Bearer ${this.keys.secretKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Initialize a transaction
   * @param {Object} data - Transaction data
   * @param {string} data.email - Customer email
   * @param {number} data.amount - Amount in kobo (multiply by 100 for Naira)
   * @param {string} data.reference - Unique transaction reference
   * @param {string} data.callback_url - URL to redirect to after payment
   * @returns {Promise<Object>} - Paystack response
   */
  async initializeTransaction(data) {
    try {
      const response = await this.http.post(
        this.config.endpoints.initializeTransaction,
        {
          ...data,
          amount: Math.round(data.amount * 100), // Convert to kobo
          callback_url: data.callback_url || this.keys.callbackUrl,
        }
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Verify a transaction
   * @param {string} reference - Transaction reference
   * @returns {Promise<Object>} - Paystack response
   */
  async verifyTransaction(reference) {
    try {
      const response = await this.http.get(
        `${this.config.endpoints.verifyTransaction}/${reference}`
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Create a transfer recipient for escrow
   * @param {Object} data - Recipient data
   * @returns {Promise<Object>} - Paystack response
   */
  async createTransferRecipient(data) {
    try {
      const response = await this.http.post(
        this.config.endpoints.createTransferRecipient,
        data
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Initiate a transfer for escrow release
   * @param {Object} data - Transfer data
   * @returns {Promise<Object>} - Paystack response
   */
  async initiateTransfer(data) {
    try {
      const response = await this.http.post(
        this.config.endpoints.initiateTransfer,
        {
          ...data,
          amount: Math.round(data.amount * 100), // Convert to kobo
        }
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Handle API errors
   * @param {Error} error - Error object
   * @returns {Error} - Formatted error
   */
  handleError(error) {
    const errorMessage = error.response?.data?.message || error.message || 'Paystack service error';
    const errorData = error.response?.data || {};
    const statusCode = error.response?.status || 500;
    
    const formattedError = new Error(errorMessage);
    formattedError.data = errorData;
    formattedError.statusCode = statusCode;
    
    return formattedError;
  }
}

module.exports = new PaystackService();