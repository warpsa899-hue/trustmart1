import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { store } from './store';
import Layout from './components/Layout';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';
import { SocketProvider } from './components/SocketProvider';
import { CurrencyProvider } from './contexts/CurrencyContext';
import AISupportChat from './components/AISupportChat';
import './App.css';

// Import your pages/components
// import HomePage from './pages/HomePage';
// import LoginPage from './pages/LoginPage';
// import RegisterPage from './pages/RegisterPage';
// ... other imports

// Create dark grey theme (no blue)
const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#2d3748', // Dark grey
      dark: '#1a202c',
      light: '#4a5568',
    },
    secondary: {
      main: '#f97316', // Orange accent
      dark: '#ea580c',
      light: '#fb923c',
    },
    background: {
      default: '#f7fafc',
      paper: '#2d3748',
    },
    text: {
      primary: '#ffffff',
      secondary: '#a0aec0',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#2d3748',
        },
      },
    },
  },
});

const paypalOptions = {
  "client-id": process.env.REACT_APP_PAYPAL_CLIENT_ID || "test",
  currency: "ZAR", // Updated to use ZAR as default
};

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <PayPalScriptProvider options={paypalOptions}>
          <SocketProvider>
            <CurrencyProvider>
              <Router>
                <Layout>
                  {/* ADD YOUR ROUTES HERE */}
                  <Routes>
                    {/* Example routes - replace with your actual routes */}
                    <Route path="/" element={<div>Home Page</div>} />
                    <Route path="/login" element={<div>Login Page</div>} />
                    <Route path="/register" element={<div>Register Page</div>} />
                    {/* Add more routes as needed */}
                  </Routes>
                </Layout>
                {/* AI Support Chat Widget - Available on all pages */}
                <AISupportChat />
              </Router>
            </CurrencyProvider>
          </SocketProvider>
        </PayPalScriptProvider>
      </ThemeProvider>
    </Provider>
  );
}

export default App;
