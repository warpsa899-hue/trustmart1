import React from 'react';
import { Container, Typography, Box, Card, CardContent, Grid } from '@mui/material';
import { useSelector } from 'react-redux';
import { AdminPanelSettings as AdminIcon } from '@mui/icons-material';

const AdminDashboard = () => {
  const { user } = useSelector(state => state.auth);

  if (user?.role !== 'admin') {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" sx={{ color: 'white' }}>
            Access Denied - Admin Only
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ color: 'white', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <AdminIcon sx={{ color: '#ff6f00' }} />
          Admin Dashboard
        </Typography>
        <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Manage your e-commerce platform
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Total Orders
              </Typography>
              <Typography variant="h4" sx={{ color: '#ff6f00' }}>
                0
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Total Revenue
              </Typography>
              <Typography variant="h4" sx={{ color: '#ff6f00' }}>
                $0.00
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Active Vendors
              </Typography>
              <Typography variant="h4" sx={{ color: '#ff6f00' }}>
                0
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Platform Fee (8%)
              </Typography>
              <Typography variant="h4" sx={{ color: '#ff6f00' }}>
                $0.00
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ mt: 4 }}>
        <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>
          Recent Activity
        </Typography>
        <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          <CardContent>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              No recent activity
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
};

export default AdminDashboard;
