import { configureStore } from '@reduxjs/toolkit';
import authSlice from './authSlice';
import cartSlice from './cartSlice';
import vendorSlice from './vendorSlice';
import productSlice from './productSlice';
import orderSlice from './orderSlice';
import notificationSlice from './notificationSlice';
import messageSlice from './messageSlice';

export const store = configureStore({
  reducer: {
    auth: authSlice,
    cart: cartSlice,
    vendors: vendorSlice,
    products: productSlice,
    orders: orderSlice,
    notifications: notificationSlice,
    messages: messageSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

