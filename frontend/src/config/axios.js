import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

// Create axios instance with default config
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // 15 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Response interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.config.method?.toUpperCase()} ${response.config.url} - Status: ${response.status}`);
    return response;
  },
  (error) => {
    const { config, response } = error;
    
    console.error(`[API Error] ${config?.method?.toUpperCase()} ${config?.url}`, {
      status: response?.status,
      message: response?.data?.message || error.message,
    });

    // Handle specific error cases
    if (!response) {
      // Network error
      error.message = 'Network error. Please check your internet connection.';
    } else if (response.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    } else if (response.status === 404) {
      error.message = 'Resource not found.';
    } else if (response.status === 500) {
      error.message = 'Server error. Please try again later.';
    } else if (response.status === 503) {
      error.message = 'Service temporarily unavailable. Please try again later.';
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
