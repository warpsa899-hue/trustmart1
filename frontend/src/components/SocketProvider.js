import React, { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import io from 'socket.io-client';
import { addNotification, setSocketConnected } from '../store/notificationSlice';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector(state => state.auth);
  const [socket, setSocket] = React.useState(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      // Initialize socket connection
      const newSocket = io(process.env.REACT_APP_SOCKET_URL || process.env.REACT_APP_API_URL?.replace('/api/v1', '') || 'http://localhost:4000', {
        auth: {
          userId: user.id || user._id,
        },
        transports: ['websocket', 'polling']
      });

      setSocket(newSocket);

      // Connection event handlers
      newSocket.on('connect', () => {
        console.log('Socket connected');
        dispatch(setSocketConnected(true));
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
        dispatch(setSocketConnected(false));
      });

      // Notification event handlers
      newSocket.on('notification', (notification) => {
        dispatch(addNotification({
          id: Date.now().toString(),
          title: notification.title,
          message: notification.message,
          type: notification.type || 'info',
          timestamp: new Date().toISOString(),
          read: false
        }));
      });

      // Order status updates
      newSocket.on('orderStatusUpdate', (data) => {
        dispatch(addNotification({
          id: Date.now().toString(),
          title: 'Order Status Update',
          message: `Your order #${data.orderId} status has been updated to: ${data.status}`,
          type: 'info',
          timestamp: new Date().toISOString(),
          read: false,
          orderId: data.orderId
        }));
      });

      // Payment confirmations
      newSocket.on('paymentConfirmed', (data) => {
        dispatch(addNotification({
          id: Date.now().toString(),
          title: 'Payment Confirmed',
          message: `Payment of $${data.amount} has been confirmed and placed in escrow`,
          type: 'success',
          timestamp: new Date().toISOString(),
          read: false,
          orderId: data.orderId
        }));
      });

      // Delivery confirmations
      newSocket.on('deliveryConfirmed', (data) => {
        dispatch(addNotification({
          id: Date.now().toString(),
          title: 'Delivery Confirmed',
          message: `Payment has been released to vendor. Thank you for shopping!`,
          type: 'success',
          timestamp: new Date().toISOString(),
          read: false,
          orderId: data.orderId
        }));
      });

      // Admin notifications (if user is admin)
      if (user.role === 'admin') {
        newSocket.on('adminNotification', (notification) => {
          dispatch(addNotification({
            id: Date.now().toString(),
            title: notification.title || 'Admin Notification',
            message: notification.message,
            type: 'warning',
            timestamp: new Date().toISOString(),
            read: false
          }));
        });

        newSocket.on('newOrder', (data) => {
          dispatch(addNotification({
            id: Date.now().toString(),
            title: 'New Order',
            message: `New order #${data.orderId} received - $${data.total}`,
            type: 'info',
            timestamp: new Date().toISOString(),
            read: false
          }));
        });
      }

      // Vendor notifications (if user is vendor)
      if (user.role === 'vendor') {
        newSocket.on('vendorNotification', (notification) => {
          dispatch(addNotification({
            id: Date.now().toString(),
            title: notification.title || 'Vendor Notification',
            message: notification.message,
            type: 'info',
            timestamp: new Date().toISOString(),
            read: false
          }));
        });

        newSocket.on('newOrderForVendor', (data) => {
          dispatch(addNotification({
            id: Date.now().toString(),
            title: 'New Order Received',
            message: `New order for ${data.productName} - $${data.amount}`,
            type: 'success',
            timestamp: new Date().toISOString(),
            read: false
          }));
        });
      }

      return () => {
        newSocket.close();
        dispatch(setSocketConnected(false));
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
        dispatch(setSocketConnected(false));
      }
    }
  }, [isAuthenticated, user, dispatch]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
};
