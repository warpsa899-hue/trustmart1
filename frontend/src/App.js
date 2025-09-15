import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { store } from './store';
import Layout from './components/Layout';
import { PayPalScriptProvider } from '@paypal/react-paypal-js';
import { SocketProvider } from './components/SocketProvider';
import { CurrencyProvider } from './contexts/CurrencyContext';
import './App.css';

// Create dark navy blue theme
const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#1a237e', // Dark navy blue
      dark: '#0d1b69',
      light: '#534bae',
    },
    secondary: {
      main: '#ff6f00',
      dark: '#e65100',
      light: '#ff8f00',
    },
    background: {
      default: '#0f1419',
      paper: '#1a237e',
    },
    text: {
      primary: '#ffffff',
      secondary: '#b0bec5',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1a237e',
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
      <CurrencyProvider>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <PayPalScriptProvider options={paypalOptions}>
            <Router>
              <SocketProvider>
                <Layout />
              </SocketProvider>
            </Router>
          </PayPalScriptProvider>
        </ThemeProvider>
      </CurrencyProvider>
    </Provider>
  );
}

export default App;
