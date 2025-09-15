import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  Rating,
  Box,
  Chip,
  IconButton,
  Avatar,
} from '@mui/material';
import {
  Store as StoreIcon,
  Star as StarIcon,
  Verified as VerifiedIcon,
} from '@mui/icons-material';

const VendorCard = ({ vendor }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/vendor/${vendor._id || vendor.id}`);
  };

  // Use real rating data from vendor model
  const averageRating = vendor.averageRating || 0;
  const ratingCount = vendor.ratingCount || 0;
  const productCount = vendor.productCount || 0; // This could be passed as a prop or fetched

  return (
    <Card 
      sx={{ 
        height: 420, // Fixed height for uniform cards
        width: '100%',
        maxWidth: 320, // Maximum width for larger screens
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        backgroundColor: '#1a237e',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        mx: 'auto', // Center the card horizontally
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 16px rgba(255, 111, 0, 0.2)',
          backgroundColor: '#283593',
        }
      }}
      onClick={handleClick}
    >
      <Box sx={{ position: 'relative', height: 160, flexShrink: 0 }}>
        <CardMedia
          component="div"
          sx={{
            height: 120,
            background: `linear-gradient(135deg, #1a237e 0%, #3f51b5 100%)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            objectFit: 'cover'
          }}
        >
          <StoreIcon sx={{ fontSize: 60, color: 'rgba(255,255,255,0.7)' }} />
          {vendor.status === 'active' && (
            <Chip
              icon={<VerifiedIcon />}
              label="Verified"
              size="small"
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                backgroundColor: '#4caf50',
                color: 'white'
              }}
            />
          )}
        </CardMedia>
        
        <Box 
          sx={{ 
            position: 'absolute',
            bottom: -30,
            left: 16,
            zIndex: 1
          }}
        >
          <Avatar
            sx={{ 
              width: 60, 
              height: 60, 
              backgroundColor: '#ff6f00',
              fontSize: 24,
              fontWeight: 'bold',
              border: '3px solid #1a237e'
            }}
          >
            {vendor.name?.charAt(0)?.toUpperCase() || 'V'}
          </Avatar>
        </Box>
      </Box>

      <CardContent sx={{ pt: 5, pb: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography variant="h6" component="h2" sx={{ mb: 1, fontWeight: 'bold' }}>
          {vendor.name || 'Unnamed Vendor'}
        </Typography>
        
        <Typography 
          variant="body2" 
          sx={{ 
            mb: 2, 
            color: 'rgba(255,255,255,0.8)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            minHeight: 60,
            flex: 1
          }}
        >
          {vendor.description || 'A trusted vendor offering quality products and excellent service.'}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          {ratingCount > 0 ? (
            <>
              <Rating 
                value={averageRating} 
                precision={0.1} 
                readOnly 
                size="small"
                sx={{ 
                  '& .MuiRating-iconFilled': {
                    color: '#ff6f00'
                  },
                  '& .MuiRating-iconEmpty': {
                    color: 'rgba(255,255,255,0.3)'
                  }
                }}
              />
              <Typography variant="body2" sx={{ ml: 1, color: 'rgba(255,255,255,0.7)' }}>
                ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
              </Typography>
            </>
          ) : (
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              No ratings yet
            </Typography>
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Chip 
            label={productCount > 0 ? `${productCount} Products` : 'No products yet'}
            size="small"
            variant="outlined"
            sx={{ 
              borderColor: productCount > 0 ? 'rgba(255,111,0,0.5)' : 'rgba(255,255,255,0.3)',
              color: productCount > 0 ? '#ff6f00' : 'rgba(255,255,255,0.7)'
            }}
          />
          <Typography 
            variant="caption" 
            sx={{ 
              color: 'rgba(255,255,255,0.6)',
              fontSize: '0.7rem'
            }}
          >
            {vendor.status === 'active' ? 'Active' : 'Inactive'}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default VendorCard;
