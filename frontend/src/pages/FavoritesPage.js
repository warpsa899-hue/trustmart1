import React from 'react';
import { Container, Typography, Box, Grid } from '@mui/material';
import { useSelector } from 'react-redux';
import { Favorite as FavoriteIcon } from '@mui/icons-material';
import ProductCard from '../components/ProductCard';
import theme from '../theme/theme';

const FavoritesPage = () => {
  const { favorites } = useSelector(state => state.products);
  const { list: products } = useSelector(state => state.products);
  
  const favoriteProducts = products.filter(product => 
    favorites.includes(product._id || product.id)
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ color: theme.colors.text.dark, mb: 4, fontWeight: 'bold' }}>
        My Favorites
      </Typography>

      {favoriteProducts.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <FavoriteIcon sx={{ fontSize: 80, color: theme.colors.accent[300], mb: 2 }} />
          <Typography variant="h6" sx={{ color: theme.colors.text.secondary, mb: 2 }}>
            No favorites yet
          </Typography>
          <Typography variant="body2" sx={{ color: theme.colors.text.tertiary }}>
            Add products to your favorites to see them here
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {favoriteProducts.map((product) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={product._id}>
              <ProductCard product={product} />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default FavoritesPage;
