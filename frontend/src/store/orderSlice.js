import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

export const createOrder = createAsyncThunk(
  'orders/createOrder',
  async (orderData, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await axios.post(
        `${API_BASE_URL}/orders`,
        orderData,
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create order');
    }
  }
);

export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await axios.get(`${API_BASE_URL}/orders`, {
        headers: { Authorization: `Bearer ${auth.token}` }
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch orders');
    }
  }
);

export const updateOrderStatus = createAsyncThunk(
  'orders/updateOrderStatus',
  async ({ orderId, status }, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await axios.put(
        `${API_BASE_URL}/orders/${orderId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update order status');
    }
  }
);

export const confirmDelivery = createAsyncThunk(
  'orders/confirmDelivery',
  async (orderId, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await axios.post(
        `${API_BASE_URL}/orders/${orderId}/confirm-delivery`,
        {},
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to confirm delivery');
    }
  }
);

const orderSlice = createSlice({
  name: 'orders',
  initialState: {
    list: [],
    currentOrder: null,
    isLoading: false,
    error: null,
    checkout: {
      isProcessing: false,
      shippingAddress: JSON.parse(localStorage.getItem('shippingAddress') || 'null'),
      paymentMethod: null,
      error: null
    }
  },
  reducers: {
    setShippingAddress: (state, action) => {
      state.checkout.shippingAddress = action.payload;
      localStorage.setItem('shippingAddress', JSON.stringify(action.payload));
    },
    setPaymentMethod: (state, action) => {
      state.checkout.paymentMethod = action.payload;
    },
    clearCheckout: (state) => {
      state.checkout = {
        isProcessing: false,
        shippingAddress: null,
        paymentMethod: null,
        error: null
      };
      localStorage.removeItem('shippingAddress');
    },
    setCurrentOrder: (state, action) => {
      state.currentOrder = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(createOrder.pending, (state) => {
        state.checkout.isProcessing = true;
        state.checkout.error = null;
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.checkout.isProcessing = false;
        state.currentOrder = action.payload;
        // Add to orders list
        if (action.payload) {
          state.list.unshift(action.payload);
        }
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.checkout.isProcessing = false;
        state.checkout.error = action.payload;
      })
      .addCase(fetchOrders.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.isLoading = false;
        state.list = action.payload?.orders || action.payload || [];
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(confirmDelivery.fulfilled, (state, action) => {
        // Update the order status in the list
        const orderIndex = state.list.findIndex(order => order._id === action.payload._id);
        if (orderIndex !== -1) {
          state.list[orderIndex] = action.payload;
        }
        if (state.currentOrder && state.currentOrder._id === action.payload._id) {
          state.currentOrder = action.payload;
        }
      });
  },
});

export const { setShippingAddress, setPaymentMethod, clearCheckout, setCurrentOrder } = orderSlice.actions;
export default orderSlice.reducer;
