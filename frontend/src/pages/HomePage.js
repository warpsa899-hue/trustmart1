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
import theme from '../theme/theme';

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
    loadData();
  }, []);
  
  const loadData = () => {
    dispatch(fetchVendors());
    dispatch(fetchProducts({ search: searchTerm, category: selectedCategory }));
  };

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
        <Typography variant="h6" sx={{ color: theme.colors.text.primary }}>
          <FilterIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Filters
        </Typography>
        <IconButton onClick={() => setFiltersOpen(false)} sx={{ color: theme.colors.text.primary }}>
          <CloseIcon />
        </IconButton>
      </Box>

      <List>
        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: theme.colors.text.primary, mb: 2 }}>
            View Mode
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
            <Button
              variant={viewMode === 'vendors' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('vendors')}
              startIcon={<StoreIcon />}
              fullWidth
              sx={{
                backgroundColor: viewMode === 'vendors' ? theme.colors.accent[500] : 'transparent',
                borderColor: theme.colors.accent[500],
                color: viewMode === 'vendors' ? 'white' : theme.colors.accent[500],
                '&:hover': { backgroundColor: viewMode === 'vendors' ? theme.colors.accent[600] : theme.colors.accent[50] }
              }}
            >
              Vendors
            </Button>
            <Button
              variant={viewMode === 'products' ? 'contained' : 'outlined'}
              onClick={() => setViewMode('products')}
              fullWidth
              sx={{
                backgroundColor: viewMode === 'products' ? theme.colors.accent[500] : 'transparent',
                borderColor: theme.colors.accent[500],
                color: viewMode === 'products' ? 'white' : theme.colors.accent[500],
                '&:hover': { backgroundColor: viewMode === 'products' ? theme.colors.accent[600] : theme.colors.accent[50] }
              }}
            >
              Products
            </Button>
          </Box>
        </ListItem>

        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: theme.colors.text.primary, mb: 2 }}>
            Category
          </Typography>
          <FormControl fullWidth>
            <Select
              value={selectedCategory}
              onChange={(e) => handleCategoryFilter(e.target.value)}
              sx={{ 
                color: theme.colors.text.primary, 
                '& .MuiOutlinedInput-notchedOutline': { borderColor: theme.colors.primary[400] },
                '& .MuiSvgIcon-root': { color: theme.colors.text.primary }
              }}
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
          <Typography variant="subtitle1" sx={{ color: theme.colors.text.primary, mb: 2 }}>
            Price Range
          </Typography>
          <Slider
            value={priceRange}
            onChange={(e, newValue) => setPriceRange(newValue)}
            valueLabelDisplay="auto"
            min={0}
            max={1000}
            sx={{ color: theme.colors.accent[500] }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="caption" sx={{ color: theme.colors.text.primary }}>
              R{priceRange[0]}
            </Typography>
            <Typography variant="caption" sx={{ color: theme.colors.text.primary }}>
              R{priceRange[1]}
            </Typography>
          </Box>
        </ListItem>

        <ListItem sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Typography variant="subtitle1" sx={{ color: theme.colors.text.primary, mb: 2 }}>
            Sort By
          </Typography>
          <FormControl fullWidth>
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              sx={{ 
                color: theme.colors.text.primary, 
                '& .MuiOutlinedInput-notchedOutline': { borderColor: theme.colors.primary[400] },
                '& .MuiSvgIcon-root': { color: theme.colors.text.primary }
              }}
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
            sx={{ 
              mt: 2,
              borderColor: theme.colors.accent[500],
              color: theme.colors.accent[500],
              '&:hover': {
                borderColor: theme.colors.accent[600],
                backgroundColor: theme.colors.accent[50]
              }
            }}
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
                <SearchIcon sx={{ color: theme.colors.primary[600] }} />
              </InputAdornment>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: theme.colors.background.white,
              color: theme.colors.text.dark,
              '& fieldset': {
                borderColor: theme.colors.primary[300],
              },
              '&:hover fieldset': {
                borderColor: theme.colors.accent[400],
              },
              '&.Mui-focused fieldset': {
                borderColor: theme.colors.accent[500],
              },
            },
          }}
        />
      </Box>

      {/* Active Filters */}
      {(searchTerm || selectedCategory) && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" sx={{ color: theme.colors.text.dark, mb: 1, fontWeight: 600 }}>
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
        <Alert 
          severity="error" 
          sx={{ mb: 3 }}
          action={
            <Button 
              color="inherit" 
              size="small" 
              onClick={loadData}
              sx={{ fontWeight: 'bold' }}
            >
              RETRY
            </Button>
          }
        >
          {vendorsError || productsError}
        </Alert>
      )}

      {/* Content */}
      {viewMode === 'vendors' ? (
        <Box>
          <Typography variant="h4" sx={{ color: theme.colors.text.dark, fontWeight: 'bold', mb: 3 }}>
            <StoreIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Featured Vendors
          </Typography>
          
          {vendorsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : vendorsError ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ color: theme.colors.text.tertiary, mb: 2 }}>
                Failed to load vendors
              </Typography>
              <Button 
                variant="contained" 
                onClick={loadData}
                sx={{
                  backgroundColor: theme.colors.accent[500],
                  '&:hover': { backgroundColor: theme.colors.accent[600] }
                }}
              >
                Retry
              </Button>
            </Box>
          ) : filteredVendors.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ color: theme.colors.text.tertiary }}>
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
          <Typography variant="h4" sx={{ color: theme.colors.text.dark, fontWeight: 'bold', mb: 3 }}>
            All Products
          </Typography>
          
          {productsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : productsError ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ color: theme.colors.text.tertiary, mb: 2 }}>
                Failed to load products
              </Typography>
              <Button 
                variant="contained" 
                onClick={loadData}
                sx={{
                  backgroundColor: theme.colors.accent[500],
                  '&:hover': { backgroundColor: theme.colors.accent[600] }
                }}
              >
                Retry
              </Button>
            </Box>
          ) : products.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="h6" sx={{ color: theme.colors.text.tertiary }}>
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
            backgroundColor: theme.colors.background.main,
            color: theme.colors.text.primary
          }
        }}
      >
        {filtersDrawer}
      </Drawer>
    </Container>
  );
};

export default HomePage;
