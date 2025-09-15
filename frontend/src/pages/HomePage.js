import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  TextField,
  InputAdornment,
  Drawer,
  List,
  ListItem,
  ListItemText,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  Button,
  Chip,
  Rating,
  IconButton,
  Container,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Close as CloseIcon,
  Star as StarIcon,
  Store as StoreIcon,
} from '@mui/icons-material';

import { fetchVendors } from '../store/vendorSlice';
import { fetchProducts, setFilters } from '../store/productSlice';
import VendorCard from '../components/VendorCard';
import ProductCard from '../components/ProductCard';

const HomePage = ({ filtersOpen, setFiltersOpen }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { list: vendors, isLoading: vendorsLoading, error: vendorsError } = useSelector(state => state.vendors);
  const { list: products, isLoading: productsLoading, error: productsError, filters } = useSelector(state => state.products);
  
  const [searchTerm, setSearchTerm] = useState(filters.search || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.category || '');
  const [priceRange, setPriceRange] = useState([0, 1000]);
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('vendors'); // 'vendors' or 'products'

  const categories = [
    'Electronics',
    'Fashion',
    'Home & Garden',
    'Sports',
    'Books',
    'Health & Beauty',
    'Automotive',
    'Toys & Games'
  ];

  useEffect(() => {
    dispatch(fetchVendors());
    dispatch(fetchProducts({ search: searchTerm, category: selectedCategory }));
  }, [dispatch]);

  const handleSearch = (value) => {
    setSearchTerm(value);
    dispatch(setFilters({ search: value }));
    dispatch(fetchProducts({ search: value, category: selectedCategory }));
  };

  const handleCategoryFilter = (category) => {
    setSelectedCategory(category);
    dispatch(setFilters({ category }));
    dispatch(fetchProducts({ search: searchTerm, category }));
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setPriceRange([0, 1000]);
    dispatch(setFilters({ search: '', category: '' }));
    dispatch(fetchProducts({}));
  };

  const filteredVendors = vendors.filter(vendor => 
    vendor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filtersDrawer = (
    <Box sx={{ width: 320, p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ color: 'white' }}>
          <FilterIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Filters
        </Typography>
        <IconButton onClick={() => setFiltersOpen(false)} sx={{ color: 'white' }}>
          <CloseIcon />
        </IconButton>
      </Box>

      <List>
        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: 'white', mb: 2 }}>
            View Mode
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
            <Button
              variant={viewMode === 'vendors' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('vendors')}
              startIcon={<StoreIcon />}
              fullWidth
            >
              Vendors
            </Button>
            <Button
              variant={viewMode === 'products' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('products')}
              fullWidth
            >
              Products
            </Button>
          </Box>
        </ListItem>

        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: 'white', mb: 2 }}>
            Category
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedCategory}
              onChange={(e) => handleCategoryFilter(e.target.value)}
              sx={{ color: 'white', '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' } }}
            >
              <MenuItem value="">All Categories</MenuItem>
              {categories.map(category => (
                <MenuItem key={category} value={category}>
                  {category}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </ListItem>

        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: 'white', mb: 2 }}>
            Price Range
          </Typography>
          <Slider
            value={priceRange}
            onChange={(e, newValue) => setPriceRange(newValue)}
            valueLabelDisplay="auto"
            min={0}
            max={1000}
            sx={{ color: '#ff6f00' }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="caption" sx={{ color: 'white' }}>
              ${priceRange[0]}
            </Typography>
            <Typography variant="caption" sx={{ color: 'white' }}>
              ${priceRange[1]}
            </Typography>
          </Box>
        </ListItem>

        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: 'white', mb: 2 }}>
            Sort By
          </Typography>
          <FormControl fullWidth>
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              sx={{ color: 'white', '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' } }}
            >
              <MenuItem value="name">Name</MenuItem>
              <MenuItem value="rating">Rating</MenuItem>
              <MenuItem value="price">Price</MenuItem>
            </Select>
          </FormControl>
        </ListItem>

        <ListItem>
          <Button 
            variant="outlined" 
            onClick={clearFilters}
            fullWidth
            sx={{ mt: 2 }}
          >
            Clear All Filters
          </Button>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Container maxWidth="xl" sx={{ py: 2 }}>
      {/* Search Bar */}
      <Box sx={{ mb: 4 }}>
        <TextField
          fullWidth
          placeholder="Search vendors, products, or categories..."
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'white' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              color: 'white',
              '& fieldset': {
                borderColor: 'rgba(255, 255, 255, 0.3)',
              },
              '&:hover fieldset': {
                borderColor: 'rgba(255, 255, 255, 0.5)',
              },
              '&.Mui-focused fieldset': {
                borderColor: '#ff6f00',
              },
            },
          }}
        />
      </Box>

      {/* Active Filters */}
      {(searchTerm || selectedCategory) && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" sx={{ color: 'white', mb: 1 }}>
            Active Filters:
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {searchTerm && (
              <Chip
                label={`Search: ${searchTerm}`}
                onDelete={() => handleSearch('')}
                color="primary"
                variant="outlined"
              />
            )}
            {selectedCategory && (
              <Chip
                label={`Category: ${selectedCategory}`}
                onDelete={() => handleCategoryFilter('')}
                color="primary"
                variant="outlined"
              />
            )}
          </Box>
        </Box>
      )}

      {/* Error Messages */}
      {(vendorsError || productsError) && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {vendorsError || productsError}
        </Alert>
      )}

      {/* Content */}
      {viewMode === 'vendors' ? (
        <Box>
          <Typography variant="h4" sx={{ color: 'white', mb: 3 }}>
            <StoreIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Featured Vendors
          </Typography>
          
          {vendorsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : filteredVendors.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                No vendors found matching your criteria
              </Typography>
            </Box>
          ) : (
            <Grid 
              container 
              spacing={3}
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(auto-fit, minmax(280px, 1fr))',
                  sm: 'repeat(auto-fit, minmax(300px, 1fr))',
                  md: 'repeat(auto-fit, minmax(320px, 1fr))'
                },
                gap: 3,
                justifyContent: 'center',
                alignItems: 'start'
              }}
            >
              {filteredVendors.map((vendor) => (
                <Box key={vendor._id} sx={{ display: 'flex', justifyContent: 'center' }}>
                  <VendorCard vendor={vendor} />
                </Box>
              ))}
            </Grid>
          )}
        </Box>
      ) : (
        <Box>
          <Typography variant="h4" sx={{ color: 'white', mb: 3 }}>
            All Products
          </Typography>
          
          {productsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : products.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                No products found matching your criteria
              </Typography>
            </Box>
          ) : (
            <Grid container spacing={3}>
              {products.map((product) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={product._id}>
                  <ProductCard product={product} />
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {/* Filters Drawer */}
      <Drawer
        anchor="right"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        sx={{
          '& .MuiDrawer-paper': {
            backgroundColor: '#1a237e',
            color: 'white'
          }
        }}
      >
        {filtersDrawer}
      </Drawer>
    </Container>
  );
};

export default HomePage;
