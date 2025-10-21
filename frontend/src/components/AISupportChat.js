import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  IconButton,
  Typography,
  TextField,
  Button,
  Avatar,
  Chip,
  CircularProgress,
  Fade,
  Collapse,
} from '@mui/material';
import {
  Chat as ChatIcon,
  Close as CloseIcon,
  Send as SendIcon,
  SmartToy as BotIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../config/axios';
import theme from '../theme/theme';

const AISupportChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "👋 Hi! I'm your AI shopping assistant. I can help you find products, track orders, and answer questions about our vendors. How can I assist you today?",
      timestamp: new Date(),
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Load suggestions when chat opens
    if (isOpen && suggestions.length === 0) {
      loadSuggestions();
    }
  }, [isOpen]);

  const loadSuggestions = async () => {
    try {
      const response = await axiosInstance.get('/ai-support/suggestions');
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  };

  const handleSendMessage = async (messageText = inputMessage) => {
    if (!messageText.trim()) return;

    const userMessage = {
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/ai-support/chat', {
        message: messageText,
        conversationHistory: messages.slice(-5), // Send last 5 messages for context
      });

      const assistantMessage = {
        role: 'assistant',
        content: response.data.response,
        data: response.data.data,
        timestamp: new Date(response.data.timestamp),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    handleSendMessage(suggestion);
  };

  const handleProductClick = (product) => {
    navigate(`/products/${product._id}`);
    setIsOpen(false);
  };

  const handleVendorClick = (vendor) => {
    navigate(`/vendors/${vendor._id}`);
    setIsOpen(false);
  };

  const renderMessageContent = (message) => {
    return (
      <Box>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
          {message.content}
        </Typography>

        {/* Render products if included */}
        {message.data?.products && message.data.products.length > 0 && (
          <Box sx={{ mt: 2 }}>
            {message.data.products.map((product) => (
              <Paper
                key={product._id}
                elevation={1}
                sx={{
                  p: 1.5,
                  mb: 1,
                  cursor: 'pointer',
                  '&:hover': { backgroundColor: theme.colors.primary[50] },
                }}
                onClick={() => handleProductClick(product)}
              >
                <Typography variant="body2" sx={{ fontWeight: 600, color: theme.colors.text.dark }}>
                  {product.name}
                </Typography>
                <Typography variant="caption" sx={{ color: theme.colors.accent[600] }}>
                  R{product.price}
                </Typography>
                {product.vendor && (
                  <Typography variant="caption" sx={{ color: theme.colors.text.tertiary, ml: 1 }}>
                    by {product.vendor.name}
                  </Typography>
                )}
              </Paper>
            ))}
          </Box>
        )}

        {/* Render vendors if included */}
        {message.data?.vendors && message.data.vendors.length > 0 && (
          <Box sx={{ mt: 2 }}>
            {message.data.vendors.map((vendor) => (
              <Chip
                key={vendor._id}
                label={vendor.name}
                onClick={() => handleVendorClick(vendor)}
                sx={{ m: 0.5, cursor: 'pointer' }}
              />
            ))}
          </Box>
        )}
      </Box>
    );
  };

  return (
    <>
      {/* Chat Window */}
      <Collapse in={isOpen}>
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 90,
            right: 20,
            width: { xs: 'calc(100% - 40px)', sm: 400 },
            height: { xs: '70vh', sm: 600 },
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1300,
            borderRadius: theme.borderRadius.lg,
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <Box
            sx={{
              background: `linear-gradient(135deg, ${theme.colors.accent[500]} 0%, ${theme.colors.accent[600]} 100%)`,
              color: 'white',
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <BotIcon />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  AI Assistant
                </Typography>
                <Typography variant="caption">Always here to help</Typography>
              </Box>
            </Box>
            <IconButton 
              onClick={() => setIsOpen(false)} 
              sx={{ 
                color: 'white',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                },
              }}
            >
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Messages */}
          <Box
            sx={{
              flex: 1,
              overflowY: 'auto',
              p: 2,
              backgroundColor: theme.colors.background.grey,
            }}
          >
            {messages.map((message, index) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
                  mb: 2,
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    gap: 1,
                    maxWidth: '80%',
                    flexDirection: message.role === 'user' ? 'row-reverse' : 'row',
                  }}
                >
                  <Avatar
                    sx={{
                      bgcolor: message.role === 'user' ? theme.colors.primary[600] : theme.colors.accent[500],
                      width: 32,
                      height: 32,
                    }}
                  >
                    {message.role === 'user' ? <PersonIcon fontSize="small" /> : <BotIcon fontSize="small" />}
                  </Avatar>
                  <Paper
                    elevation={1}
                    sx={{
                      p: 1.5,
                      backgroundColor: message.role === 'user' ? theme.colors.primary[100] : theme.colors.background.white,
                      color: theme.colors.text.dark,
                      borderRadius: theme.borderRadius.md,
                    }}
                  >
                    {renderMessageContent(message)}
                    <Typography variant="caption" sx={{ color: theme.colors.text.tertiary, mt: 0.5, display: 'block' }}>
                      {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                  </Paper>
                </Box>
              </Box>
            ))}

            {isLoading && (
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Avatar sx={{ bgcolor: theme.colors.accent[500], width: 32, height: 32 }}>
                  <BotIcon fontSize="small" />
                </Avatar>
                <Paper elevation={1} sx={{ p: 1.5 }}>
                  <CircularProgress size={20} />
                </Paper>
              </Box>
            )}

            <div ref={messagesEndRef} />
          </Box>

          {/* Suggestions */}
          {messages.length === 1 && suggestions.length > 0 && (
            <Box sx={{ px: 2, py: 1, borderTop: `1px solid ${theme.colors.primary[200]}` }}>
              <Typography variant="caption" sx={{ color: theme.colors.text.tertiary, mb: 1, display: 'block' }}>
                Suggested questions:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {suggestions.slice(0, 3).map((suggestion, index) => (
                  <Chip
                    key={index}
                    label={suggestion}
                    size="small"
                    onClick={() => handleSuggestionClick(suggestion)}
                    sx={{ cursor: 'pointer', fontSize: '0.75rem' }}
                  />
                ))}
              </Box>
            </Box>
          )}

          {/* Input */}
          <Box sx={{ p: 2, borderTop: `1px solid ${theme.colors.primary[200]}`, backgroundColor: 'white' }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Type your message..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={isLoading}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: theme.borderRadius.md,
                    backgroundColor: theme.colors.background.white,
                  },
                  '& .MuiInputBase-input': {
                    color: theme.colors.text.dark,
                  },
                  '& .MuiInputBase-input::placeholder': {
                    color: theme.colors.text.secondary,
                    opacity: 1,
                  },
                }}
              />
              <IconButton
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isLoading}
                sx={{
                  bgcolor: theme.colors.accent[500],
                  color: 'white',
                  '&:hover': { bgcolor: theme.colors.accent[600] },
                  '&:disabled': { bgcolor: theme.colors.primary[200] },
                }}
              >
                <SendIcon />
              </IconButton>
            </Box>
          </Box>
        </Paper>
      </Collapse>

      {/* Floating Button */}
      <Fade in={!isOpen}>
        <IconButton
          onClick={() => setIsOpen(true)}
          sx={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            width: 60,
            height: 60,
            background: `linear-gradient(135deg, ${theme.colors.accent[500]} 0%, ${theme.colors.accent[600]} 100%)`,
            color: 'white',
            boxShadow: 4,
            zIndex: 1300,
            '&:hover': {
              background: `linear-gradient(135deg, ${theme.colors.accent[600]} 0%, ${theme.colors.accent[700]} 100%)`,
              transform: 'scale(1.1)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          <ChatIcon sx={{ fontSize: 28 }} />
        </IconButton>
      </Fade>
    </>
  );
};

export default AISupportChat;
