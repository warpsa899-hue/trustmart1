import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../config/axios';

// Create a new message
export const createMessage = createAsyncThunk(
  'messages/create',
  async (messageData, { getState, rejectWithValue }) => {
    try {
      const response = await axiosInstance.post('/messages', messageData);
      return response.data.message;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
    }
  }
);

// Get my messages
export const getMyMessages = createAsyncThunk(
  'messages/getMyMessages',
  async (filters = {}, { getState, rejectWithValue }) => {
    try {
      const response = await axiosInstance.get('/messages/my-messages', { params: filters });
      return response.data.messages;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages');
    }
  }
);

// Get all messages (admin only)
export const getAllMessages = createAsyncThunk(
  'messages/getAll',
  async (filters = {}, { getState, rejectWithValue }) => {
    try {
      const response = await axiosInstance.get('/messages', { params: filters });
      return {
        messages: response.data.messages,
        stats: response.data.stats
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch messages');
    }
  }
);

// Get single message
export const getMessage = createAsyncThunk(
  'messages/getOne',
  async (messageId, { getState, rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/messages/${messageId}`);
      return response.data.message;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch message');
    }
  }
);

// Reply to message
export const replyToMessage = createAsyncThunk(
  'messages/reply',
  async ({ messageId, content }, { getState, rejectWithValue }) => {
    try {
      const response = await axiosInstance.post(`/messages/${messageId}/reply`, { content });
      return response.data.message;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send reply');
    }
  }
);

// Update message status (admin only)
export const updateMessageStatus = createAsyncThunk(
  'messages/updateStatus',
  async ({ messageId, status, priority, assignedTo }, { getState, rejectWithValue }) => {
    try {
      const response = await axiosInstance.patch(`/messages/${messageId}/status`, { status, priority, assignedTo });
      return response.data.message;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update message');
    }
  }
);

const initialState = {
  messages: [],
  currentMessage: null,
  stats: {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    unread: 0
  },
  isLoading: false,
  error: null,
  success: false
};

const messageSlice = createSlice({
  name: 'messages',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    clearCurrentMessage: (state) => {
      state.currentMessage = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Create message
      .addCase(createMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages.unshift(action.payload);
        state.success = true;
      })
      .addCase(createMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Get my messages
      .addCase(getMyMessages.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getMyMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages = action.payload;
      })
      .addCase(getMyMessages.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Get all messages (admin)
      .addCase(getAllMessages.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAllMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages = action.payload.messages;
        state.stats = action.payload.stats;
      })
      .addCase(getAllMessages.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Get single message
      .addCase(getMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentMessage = action.payload;
      })
      .addCase(getMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Reply to message
      .addCase(replyToMessage.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(replyToMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentMessage = action.payload;
        
        // Update in messages list
        const index = state.messages.findIndex(m => m._id === action.payload._id);
        if (index !== -1) {
          state.messages[index] = action.payload;
        }
      })
      .addCase(replyToMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Update message status
      .addCase(updateMessageStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateMessageStatus.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentMessage = action.payload;
        
        // Update in messages list
        const index = state.messages.findIndex(m => m._id === action.payload._id);
        if (index !== -1) {
          state.messages[index] = action.payload;
        }
      })
      .addCase(updateMessageStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  }
});

export const { clearError, clearSuccess, clearCurrentMessage } = messageSlice.actions;
export default messageSlice.reducer;
