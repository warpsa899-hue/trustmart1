const Product = require('../models/Product');
const Order = require('../models/Order');
const Vendor = require('../models/Vendor');
const { HfInference } = require('@huggingface/inference');
const logger = require('../utils/logger');

// Initialize HuggingFace with error handling
let hf;
try {
  if (process.env.HUGGINGFACE_API_KEY) {
    hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
  } else {
    logger.warn('HUGGINGFACE_API_KEY not configured - AI features will use fallback responses');
  }
} catch (error) {
  logger.error('Failed to initialize HuggingFace:', error.message);
}

// ============================================================================
// RATE LIMITING & RETRY LOGIC
// ============================================================================

const RATE_LIMIT_CONFIG = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2
};

// Request queue for managing API calls
class RequestQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.lastRequestTime = 0;
    this.minRequestInterval = 500; // Minimum 500ms between requests
  }

  async add(fn) {
    return new Promise((resolve, reject) => {
      this.queue.push({ fn, resolve, reject });
      this.process();
    });
  }

  async process() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    
    while (this.queue.length > 0) {
      const { fn, resolve, reject } = this.queue.shift();
      
      // Enforce minimum interval between requests
      const timeSinceLastRequest = Date.now() - this.lastRequestTime;
      if (timeSinceLastRequest < this.minRequestInterval) {
        await new Promise(r => setTimeout(r, this.minRequestInterval - timeSinceLastRequest));
      }
      
      try {
        this.lastRequestTime = Date.now();
        const result = await fn();
        resolve(result);
      } catch (error) {
        reject(error);
      }
    }
    
    this.processing = false;
  }
}

const requestQueue = new RequestQueue();

// Exponential backoff retry logic
const retryWithBackoff = async (fn, retries = RATE_LIMIT_CONFIG.maxRetries) => {
  let lastError;
  
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Check if it's a rate limit error (429)
      const isRateLimitError = error.status === 429 || 
                               error.message?.includes('429') ||
                               error.message?.includes('rate limit') ||
                               error.message?.includes('Too many requests');
      
      if (isRateLimitError && attempt < retries - 1) {
        const delay = Math.min(
          RATE_LIMIT_CONFIG.initialDelay * Math.pow(RATE_LIMIT_CONFIG.backoffMultiplier, attempt),
          RATE_LIMIT_CONFIG.maxDelay
        );
        
        logger.warn(`Rate limited (429). Retrying in ${delay}ms (attempt ${attempt + 1}/${retries})`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      
      // Don't retry on other errors or if max retries reached
      throw error;
    }
  }
  
  throw lastError;
};

// ============================================================================
// AI RESPONSE GENERATION
// ============================================================================

// Generate AI response using HuggingFace
const generateAIResponse = async (userQuery, context) => {
  try {
    // Skip AI call if no API key configured
    if (!hf) {
      logger.info('HuggingFace not configured, using fallback response');
      return generateFallbackResponse(userQuery, context);
    }

    // Prepare context summary for AI
    const contextSummary = {
      productsAvailable: context.products?.length || 0,
      topProducts: context.products?.slice(0, 3).map(p => `${p.name} (R${p.price})`).join(', '),
      ordersCount: context.orders?.length || 0,
      recentOrder: context.orders?.[0] ? `Order #${context.orders[0]._id.toString().slice(-6)} is ${context.orders[0].status}` : 'No orders found',
      vendorsCount: context.vendors?.length || 0,
      topVendors: context.vendors?.slice(0, 2).map(v => v.name).join(', '),
    };

    // Build system prompt with database context
    const systemPrompt = `You are a helpful e-commerce shopping assistant. Answer customer questions based on this real-time data from the database:

Available Products: ${contextSummary.productsAvailable} products
${contextSummary.topProducts ? `Featured: ${contextSummary.topProducts}` : ''}
Customer Orders: ${contextSummary.recentOrder}
Top Vendors: ${contextSummary.topVendors || 'Various vendors available'}

Provide helpful, friendly, concise responses. If asked about products, mention specific names and prices from the data above. Keep responses under 100 words.`;

    // Use request queue and retry logic for API call
    const response = await requestQueue.add(() =>
      retryWithBackoff(async () => {
        return await hf.textGeneration({
          model: 'mistralai/Mistral-7B-Instruct-v0.2',
          inputs: `${systemPrompt}\n\nCustomer: ${userQuery}\n\nAssistant:`,
          parameters: {
            max_new_tokens: 150,
            temperature: 0.7,
            top_p: 0.9,
            return_full_text: false,
            stop: ['\n\n', 'Customer:']
          }
        });
      })
    );

    const aiMessage = response.generated_text.trim();
    
    // Determine response type and attach relevant data
    const query = userQuery.toLowerCase();
    
    // Attach relevant products if query is about products
    if (query.includes('product') || query.includes('item') || query.includes('buy') || query.includes('shop') || query.includes('sell')) {
      return {
        message: aiMessage,
        products: context.products?.slice(0, 5),
        type: 'product_list'
      };
    }
    
    // Attach order info if query is about orders
    if (query.includes('order') || query.includes('track') || query.includes('delivery') || query.includes('ship')) {
      return {
        message: aiMessage,
        orders: context.orders?.slice(0, 3),
        type: 'order_status'
      };
    }
    
    // Attach vendor info if query is about vendors
    if (query.includes('vendor') || query.includes('seller') || query.includes('store')) {
      return {
        message: aiMessage,
        vendors: context.vendors?.slice(0, 3),
        type: 'vendor_list'
      };
    }
    
    // Return generic AI response
    return {
      message: aiMessage,
      type: 'chat'
    };
    
  } catch (error) {
    logger.error('HuggingFace AI Error:', {
      message: error.message,
      status: error.status,
      code: error.code
    });
    
    // Fall back to contextual response
    return generateFallbackResponse(userQuery, context);
  }
};

// Generate fallback response when AI is unavailable
const generateFallbackResponse = (userQuery, context) => {
  const query = userQuery.toLowerCase();
  
  if (query.includes('product') || query.includes('item') || query.includes('buy')) {
    if (context.products && context.products.length > 0) {
      const productList = context.products.slice(0, 5).map(p => 
        `- ${p.name} (R${p.price}) - ${p.stock > 0 ? 'In Stock' : 'Out of Stock'}`
      ).join('\n');
      
      return {
        message: `I found ${context.products.length} products for you:\n\n${productList}\n\nWould you like more details?`,
        products: context.products.slice(0, 5),
        type: 'product_list'
      };
    }
  }
  
  if (query.includes('order') || query.includes('track')) {
    if (context.orders && context.orders.length > 0) {
      const recentOrder = context.orders[0];
      return {
        message: `Your most recent order (#${recentOrder._id.toString().slice(-6)}) is currently "${recentOrder.status}". ${
          recentOrder.status === 'delivered' ? 'It has been delivered!' :
          recentOrder.status === 'shipped' ? 'It\'s on the way!' :
          'We\'re processing it now.'
        }`,
        orders: [recentOrder],
        type: 'order_status'
      };
    } else {
      return {
        message: "I couldn't find any orders associated with your account. Would you like to browse our products?",
        type: 'no_orders'
      };
    }
  }
  
  if (query.includes('vendor') || query.includes('seller') || query.includes('store')) {
    if (context.vendors && context.vendors.length > 0) {
      const vendorList = context.vendors.slice(0, 3).map(v => 
        `- ${v.name} (${v.averageRating ? v.averageRating.toFixed(1) + '⭐' : 'New vendor'})`
      ).join('\n');
      
      return {
        message: `Here are our top vendors:\n\n${vendorList}\n\nWhich one would you like to explore?`,
        vendors: context.vendors.slice(0, 3),
        type: 'vendor_list'
      };
    }
  }
  
  // Default fallback
  return {
    message: "I'm here to help! You can ask me about:\n\n📦 Products and availability\n🚚 Order tracking\n🏪 Our vendors\n💰 Prices and deals\n\nWhat would you like to know?",
    type: 'help'
  };
};

// ============================================================================
// CONTROLLER EXPORTS
// ============================================================================

// Chat with AI support
exports.chat = async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;
    const userId = req.user?.id;
    
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Message is required and must be a non-empty string' 
      });
    }
    
    // Gather context from database
    const context = {};
    
    try {
      // Get relevant products based on query keywords
      const keywords = message.toLowerCase().split(' ').filter(word => word.length > 3);
      if (keywords.length > 0) {
        const searchRegex = keywords.map(k => new RegExp(k, 'i'));
        context.products = await Product.find({
          status: 'active',
          $or: [
            { name: { $in: searchRegex } },
            { description: { $in: searchRegex } },
            { category: { $in: searchRegex } }
          ]
        })
        .populate('vendor', 'name')
        .limit(10)
        .lean()
        .catch(err => {
          logger.error('Error searching products by keyword:', err.message);
          return [];
        });
      }
      
      // If no products found by keyword, get popular products
      if (!context.products || context.products.length === 0) {
        context.products = await Product.find({ status: 'active' })
          .populate('vendor', 'name')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean()
          .catch(err => {
            logger.error('Error fetching popular products:', err.message);
            return [];
          });
      }
      
      // Get user's orders if logged in
      if (userId) {
        context.orders = await Order.find({ user: userId })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate('items.product', 'name')
          .lean()
          .catch(err => {
            logger.error('Error fetching user orders:', err.message);
            return [];
          });
      }
      
      // Get active vendors
      context.vendors = await Vendor.find({ status: 'active' })
        .sort({ averageRating: -1 })
        .limit(5)
        .lean()
        .catch(err => {
          logger.error('Error fetching vendors:', err.message);
          return [];
        });
    } catch (dbError) {
      logger.error('Database error while gathering context:', dbError.message);
      // Continue with empty context
    }
    
    // Generate AI response
    const aiResponse = await generateAIResponse(message, context);
    
    // Log conversation for training/improvement
    logger.info(`[AI Support] User: ${message.substring(0, 100)} | Response Type: ${aiResponse.type}`);
    
    res.json({
      success: true,
      response: aiResponse.message,
      data: {
        products: aiResponse.products,
        orders: aiResponse.orders,
        vendors: aiResponse.vendors,
        type: aiResponse.type
      },
      timestamp: new Date()
    });
    
  } catch (error) {
    logger.error('AI Support chat error:', {
      message: error.message,
      stack: error.stack
    });
    
    res.status(500).json({ 
      success: false,
      message: 'Sorry, I encountered an error. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get suggested questions
exports.getSuggestions = async (req, res) => {
  try {
    const suggestions = [
      "What products do you have available?",
      "Track my recent order",
      "Show me affordable products",
      "Who are your top vendors?",
      "Do you have electronics?",
      "Show me products under R500",
      "What's your return policy?"
    ];
    
    res.json({ 
      success: true,
      suggestions 
    });
  } catch (error) {
    logger.error('Error getting suggestions:', error.message);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Get AI response (legacy endpoint)
const getAIResponse = async (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ 
        success: false,
        message: 'Query is required' 
      });
    }

    if (!hf) {
      return res.status(503).json({ 
        success: false,
        message: 'AI service is not available. Please try again later.' 
      });
    }

    const response = await requestQueue.add(() =>
      retryWithBackoff(async () => {
        return await hf.textGeneration({
          model: 'gpt2',
          inputs: query,
          parameters: {
            max_length: 100,
            temperature: 0.7
          }
        });
      })
    );

    res.json({ 
      success: true,
      response: response.generated_text 
    });
  } catch (error) {
    logger.error('AI Support Error:', {
      message: error.message,
      status: error.status
    });
    
    res.status(500).json({ 
      success: false,
      message: 'Error processing AI request',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  chat: exports.chat,
  getSuggestions: exports.getSuggestions,
  getAIResponse
};
