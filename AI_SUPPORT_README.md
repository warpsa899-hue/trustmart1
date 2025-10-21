# AI Customer Support System

## Overview
An intelligent customer support chatbot that queries your database in real-time to help customers with:
- Product searches and recommendations
- Order tracking and status updates
- Vendor information
- Price comparisons and deals

## Features

### ✅ What's Implemented

1. **Database-Connected AI**
   - Queries products, orders, and vendors from your MongoDB database
   - Provides real-time, context-aware responses
   - Works for both authenticated and guest users

2. **Smart Product Search**
   - Keyword-based product search
   - Category filtering
   - Price range queries (e.g., "show me affordable products")

3. **Order Tracking**
   - Personalized order status updates for logged-in users
   - Recent order history

4. **Vendor Information**
   - List top-rated vendors
   - Vendor ratings and details

5. **Interactive UI**
   - Floating chat button (bottom-right corner)
   - Collapsible chat window
   - Clickable product/vendor cards that navigate to detail pages
   - Suggested questions for new users
   - Auto-scrolling chat history

## How It Works

### Backend (`aiSupportController.js`)

```javascript
// 1. Receives user message
// 2. Extracts keywords from message
// 3. Queries database for relevant data:
//    - Products matching keywords
//    - User's orders (if logged in)
//    - Active vendors
// 4. Generates intelligent response
// 5. Returns response with structured data
```

### Frontend (`AISupportChat.js`)

- Floating chat button visible on all pages
- Real-time messaging interface
- Product/vendor cards that users can click
- Conversation history stored in component state
- Auto-suggestions on first interaction

## API Endpoints

### POST `/api/v1/ai-support/chat`
Chat with AI assistant

**Request Body:**
```json
{
  "message": "Show me affordable electronics",
  "conversationHistory": []
}
```

**Response:**
```json
{
  "response": "Here are some affordable options under R500...",
  "data": {
    "products": [...],
    "vendors": [...],
    "type": "product_list"
  },
  "timestamp": "2025-10-18T00:48:01Z"
}
```

### GET `/api/v1/ai-support/suggestions`
Get suggested questions

**Response:**
```json
{
  "suggestions": [
    "What products do you have available?",
    "Track my recent order",
    "Show me affordable products"
  ]
}
```

## Example Queries the AI Can Handle

- "What products do you have?"
- "Show me affordable electronics"
- "Track my order"
- "Who are your best vendors?"
- "Do you have smartphones?"
- "Show me products under R500"

## Upgrading to OpenAI (Optional)

The system currently uses rule-based responses. To integrate OpenAI:

1. Install OpenAI package:
```bash
cd backend
npm install openai
```

2. Add OpenAI API key to `.env`:
```
OPENAI_API_KEY=your_api_key_here
```

3. Uncomment and modify the OpenAI integration in `aiSupportController.js`:
```javascript
const { Configuration, OpenAIApi } = require('openai');

const configuration = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
const openai = new OpenAIApi(configuration);

const generateAIResponse = async (userQuery, context) => {
  const systemPrompt = `You are a helpful e-commerce assistant...`;
  
  const completion = await openai.createChatCompletion({
    model: "gpt-3.5-turbo",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userQuery }
    ],
  });

  return {
    message: completion.data.choices[0].message.content,
    type: 'ai_response'
  };
};
```

## Customization

### Adding New Query Types

Edit `aiSupportController.js` and add new conditions:

```javascript
// Shipping queries
if (query.includes('shipping') || query.includes('delivery time')) {
  return {
    message: "We offer free shipping on orders over R500...",
    type: 'shipping_info'
  };
}
```

### Modifying UI Colors

Edit `AISupportChat.js` styling:

```javascript
background: `linear-gradient(135deg, ${theme.colors.accent[500]} 0%, ${theme.colors.accent[600]} 100%)`,
```

### Changing Chat Position

Modify the floating button position in `AISupportChat.js`:

```javascript
position: 'fixed',
bottom: 20,  // Change this
right: 20,   // Change this
```

## Files Modified/Created

### Backend
- ✅ `backend/src/controllers/aiSupportController.js` - AI logic & database queries
- ✅ `backend/src/routes/aiSupport.js` - API routes
- ✅ `backend/src/middleware/optionalAuth.js` - Auth for guest/logged-in users
- ✅ `backend/src/app.js` - Added AI support routes

### Frontend
- ✅ `frontend/src/components/AISupportChat.js` - Chat UI component
- ✅ `frontend/src/App.js` - Added chat widget to all pages
- ✅ `frontend/src/pages/FavoritesPage.js` - Fixed text visibility
- ✅ `frontend/src/pages/VendorPage.js` - Fixed InputLabel text visibility

## Testing

1. Start backend server:
```bash
cd backend
npm start
```

2. Start frontend:
```bash
cd frontend
npm start
```

3. Look for the orange chat button in the bottom-right corner

4. Try these test queries:
   - "Show me products"
   - "Track my order" (when logged in)
   - "What vendors do you have?"
   - "Show me affordable items"

## Future Enhancements

- [ ] Integrate OpenAI for more natural conversations
- [ ] Add conversation history persistence (save to database)
- [ ] Multi-language support
- [ ] Voice input/output
- [ ] Image recognition for product queries
- [ ] Sentiment analysis for customer feedback
- [ ] Admin dashboard for viewing chat analytics

## Troubleshooting

**Chat button not showing:**
- Check that `AISupportChat` is imported in `App.js`
- Verify z-index is high enough (default: 1300)

**No responses from AI:**
- Check backend console for errors
- Verify `/api/v1/ai-support/chat` endpoint is accessible
- Check MongoDB connection

**Products not appearing:**
- Verify products exist in database with `status: 'active'`
- Check product schema has required fields (name, price, etc.)

## Summary

✅ **Fixed text visibility issues:**
- Favorites page now uses dark text
- Vendor page InputLabels now visible

✅ **Created AI Support System:**
- Database-connected chatbot
- Real-time product/order/vendor queries
- Beautiful, responsive UI
- Works for all users (guests & logged-in)
- Easy to upgrade to OpenAI

The AI assistant is now live on your e-commerce app! 🎉
