const Product = require('../models/Product');
const Order = require('../models/Order');
const Vendor = require('../models/Vendor');
const { HfInference } = require('@huggingface/inference');

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Generate AI response using HuggingFace
const generateAIResponse = async (userQuery, context) => {
  try {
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

    // Call HuggingFace AI model (using free Mistral-7B model)
    const response = await hf.textGeneration({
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
    console.error('HuggingFace AI Error:', error.message);
    
    // Fallback to simple contextual response if AI fails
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
  }
};

// Chat with AI support
exports.chat = async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;
    const userId = req.user?.id;
    
    if (!message) {
      return res.status(400).json({ message: 'Message is required' });
    }
    
    // Gather context from database
    const context = {};
    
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
      .lean();
    }
    
    // If no products found by keyword, get popular products
    if (!context.products || context.products.length === 0) {
      context.products = await Product.find({ status: 'active' })
        .populate('vendor', 'name')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
    }
    
    // Get user's orders if logged in
    if (userId) {
      context.orders = await Order.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('items.product', 'name')
        .lean();
    }
    
    // Get active vendors
    context.vendors = await Vendor.find({ status: 'active' })
      .sort({ averageRating: -1 })
      .limit(5)
      .lean();
    
    // Generate AI response
    const aiResponse = await generateAIResponse(message, context);
    
    // Log conversation for training/improvement
    console.log(`[AI Support] User: ${message} | Response Type: ${aiResponse.type}`);
    
    res.json({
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
    console.error('AI Support error:', error);
    res.status(500).json({ 
      message: 'Sorry, I encountered an error. Please try again.',
      error: error.message 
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
    
    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAIResponse = async (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ message: 'Query is required' });
    }

    const response = await hf.textGeneration({
      model: 'gpt2',
      inputs: query,
      parameters: {
        max_length: 100,
        temperature: 0.7
      }
    });

    res.json({ response: response.generated_text });
  } catch (error) {
    console.error('AI Support Error:', error);
    res.status(500).json({ message: 'Error processing AI request' });
  }
};

module.exports = {
  getAIResponse
};
