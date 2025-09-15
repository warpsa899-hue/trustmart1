import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Grid,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  Button,
  Fab,
} from '@mui/material';
import {
  Search as SearchIcon,
  Store as StoreIcon,
  Add as AddIcon,
} from '@mui/icons-material';

import { fetchVendors } from '../store/vendorSlice';
import VendorCard from '../components/VendorCard';

const VendorsListPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { list: vendors, isLoading, error } = useSelector(state => state.vendors);
  const { user, isAuthenticated } = useSelector(state => state.auth);
  
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    dispatch(fetchVendors());
  }, [dispatch]);

  const filteredVendors = vendors.filter(vendor => 
    vendor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleBecomeVendor = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate('/vendor-registration');
  };

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h3" sx={{ color: 'white', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
            <StoreIcon sx={{ mr: 2, fontSize: 40 }} />
            All Vendors
          </Typography>
          
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleBecomeVendor}
            sx={{
              backgroundColor: '#ff6f00',
              '&:hover': { backgroundColor: '#e65100' },
              py: 1.5,
              px: 3,
            }}
          >
            Become a Vendor
          </Button>
        </Box>

        <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.8)', mb: 3 }}>
          Discover trusted vendors and their quality products
        </Typography>

        {/* Search Bar */}
        <TextField
          fullWidth
          placeholder="Search vendors by name, description, or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'white' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            maxWidth: 600,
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

      {/* Content */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={60} />
        </Box>
      ) : filteredVendors.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <StoreIcon sx={{ fontSize: 120, color: 'rgba(255,255,255,0.3)', mb: 3 }} />
          <Typography variant="h4" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
            {searchTerm ? 'No vendors found' : 'No vendors available yet'}
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.5)', mb: 4, maxWidth: 500, mx: 'auto' }}>
            {searchTerm 
              ? 'Try adjusting your search terms or browse all vendors.'
              : 'Be the first to join our marketplace! Click the "Become a Vendor" button to get started.'
            }
          </Typography>
          {!searchTerm && (
            <Button
              variant="contained"
              size="large"
              startIcon={<AddIcon />}
              onClick={handleBecomeVendor}
              sx={{
                backgroundColor: '#ff6f00',
                '&:hover': { backgroundColor: '#e65100' },
                py: 1.5,
                px: 4,
              }}
            >
              Become a Vendor
            </Button>
          )}
        </Box>
      ) : (
        <>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              {searchTerm ? 
                `Found ${filteredVendors.length} vendor${filteredVendors.length !== 1 ? 's' : ''} matching "${searchTerm}"` :
                `${filteredVendors.length} vendor${filteredVendors.length !== 1 ? 's' : ''} available`
              }
            </Typography>
          </Box>
          
          <Grid container spacing={3}>
            {filteredVendors.map((vendor) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={vendor._id || vendor.id}>
                <VendorCard vendor={vendor} />
              </Grid>
            ))}
          </Grid>
        </>
      )}

      {/* Floating Action Button for Mobile */}
      <Fab
        color="primary"
        aria-label="become vendor"
        onClick={handleBecomeVendor}
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          backgroundColor: '#ff6f00',
          '&:hover': { backgroundColor: '#e65100' },
          display: { xs: 'flex', md: 'none' }
        }}
      >
        <AddIcon />
      </Fab>
    </Container>
  );
};

export default VendorsListPage;
