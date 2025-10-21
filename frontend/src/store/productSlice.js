import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../config/axios';

// Helper function for retry logic
const retryRequest = async (fn, retries = 3, delay = 1000) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
};

export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async ({ search, category, vendorId, page = 1 } = {}, { rejectWithValue }) => {
    try {
      const response = await retryRequest(async () => {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (category) params.append('category', category);
        if (vendorId) params.append('vendorId', vendorId);
        params.append('page', page);
        
        return await axiosInstance.get(`/products?${params.toString()}`);
      });
      
      // Handle different response structures
      const data = response.data;
      
      if (data.success === false) {
        throw new Error(data.message || 'Failed to fetch products');
      }
      
      return {
        products: data.products || data.data || data || [],
        currentPage: data.pagination?.page || data.currentPage || data.page || 1,
        totalPages: data.pagination?.pages || data.totalPages || data.pages || 1,
        total: data.pagination?.total || data.total || data.count || (data.products ? data.products.length : 0)
      };
    } catch (error) {
      console.error('Product fetch error:', error);
      return rejectWithValue(
        error.response?.data?.message || 
        error.message || 
        'Failed to fetch products. Please check your connection.'
      );
    }
  }
);

export const fetchProductById = createAsyncThunk(
  'products/fetchProductById',
  async (productId, { rejectWithValue }) => {
    try {
      const response = await retryRequest(async () => {
        return await axiosInstance.get(`/products/${productId}`);
      });
      
      const data = response.data;
      
      if (data.success === false) {
        throw new Error(data.message || 'Failed to fetch product');
      }
      
      return data.product || data.data || data;
    } catch (error) {
      console.error('Product fetch error:', error);
      return rejectWithValue(
        error.response?.data?.message || 
        error.message || 
        'Failed to fetch product. Please check your connection.'
      );
    }
  }
);

const productSlice = createSlice({
  name: 'products',
  initialState: {
    list: [],
    currentProduct: null,
    favorites: (() => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const storageKey = user ? `favorites_${user._id}` : 'favorites';
        const favoritesData = localStorage.getItem(storageKey) || localStorage.getItem('favorites') || '[]';
        return JSON.parse(favoritesData);
      } catch (error) {
        console.error('Error loading favorites:', error);
        return [];
      }
    })(),
    isLoading: false,
    error: null,
    pagination: {
      currentPage: 1,
      totalPages: 1,
      totalProducts: 0
    },
    filters: {
      search: '',
      category: '',
      vendorId: ''
    }
  },
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    addToFavorites: (state, action) => {
      const productId = action.payload;
      if (!state.favorites.includes(productId)) {
        state.favorites.push(productId);
        // Store favorites with user ID if logged in
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const storageKey = user ? `favorites_${user._id}` : 'favorites';
        localStorage.setItem(storageKey, JSON.stringify(state.favorites));
        localStorage.setItem('favorites', JSON.stringify(state.favorites)); // Backward compatibility
      }
    },
    removeFromFavorites: (state, action) => {
      const productId = action.payload;
      state.favorites = state.favorites.filter(id => id !== productId);
      // Store favorites with user ID if logged in
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const storageKey = user ? `favorites_${user._id}` : 'favorites';
      localStorage.setItem(storageKey, JSON.stringify(state.favorites));
      localStorage.setItem('favorites', JSON.stringify(state.favorites)); // Backward compatibility
    },
    clearCurrentProduct: (state) => {
      state.currentProduct = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        state.list = Array.isArray(action.payload?.products) ? action.payload.products : [];
        state.pagination = {
          currentPage: action.payload?.currentPage || 1,
          totalPages: action.payload?.totalPages || 1,
          totalProducts: action.payload?.total || state.list.length
        };
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(fetchProductById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        state.currentProduct = action.payload;
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { setFilters, addToFavorites, removeFromFavorites, clearCurrentProduct } = productSlice.actions;
export default productSlice.reducer;
