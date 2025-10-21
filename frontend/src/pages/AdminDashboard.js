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

  const adminResponsibilities = [
    {
      title: 'Platform Oversight',
      description: 'Monitor and manage all platform activities, transactions, and user interactions',
      icon: '👁️'
    },
    {
      title: 'Vendor Management',
      description: 'Approve, verify, and manage vendor accounts and their compliance with platform policies',
      icon: '🏪'
    },
    {
      title: 'Payment Processing',
      description: 'Oversee escrow system, manage platform fees (8%), and ensure timely vendor payments',
      icon: '💳'
    },
    {
      title: 'Dispute Resolution',
      description: 'Handle customer complaints, disputes, and provide fair resolutions',
      icon: '⚖️'
    },
    {
      title: 'Security & Compliance',
      description: 'Ensure platform security, data protection, and regulatory compliance',
      icon: '🔒'
    },
    {
      title: 'Performance Analytics',
      description: 'Track platform metrics, revenue, user growth, and system performance',
      icon: '📊'
    }
  ];

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header with White Background */}
      <Box sx={{ mb: 4, backgroundColor: 'white', p: 3, borderRadius: 2 }}>
        <Typography variant="h4" sx={{ color: '#333333', mb: 1, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 'bold' }}>
          <AdminIcon sx={{ color: '#ff6f00' }} />
          Admin Dashboard
        </Typography>
        <Typography variant="body1" sx={{ color: '#666666' }}>
          Manage and oversee the TrustMart e-commerce platform
        </Typography>
      </Box>

      {/* Admin Responsibilities Grid */}
      <Grid container spacing={3}>
        {adminResponsibilities.map((responsibility, index) => (
          <Grid item xs={12} sm={6} md={4} key={index}>
            <Card sx={{ 
              backgroundColor: '#2d3748', 
              color: 'white',
              height: '100%',
              transition: 'transform 0.3s ease, box-shadow 0.3s ease',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 8px 24px rgba(255, 111, 0, 0.2)'
              }
            }}>
              <CardContent>
                <Box sx={{ fontSize: '2.5rem', mb: 2 }}>
                  {responsibility.icon}
                </Box>
                <Typography variant="h6" sx={{ mb: 1, fontWeight: 'bold', color: '#ff6f00' }}>
                  {responsibility.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.6 }}>
                  {responsibility.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Admin Stats Section */}
      <Box sx={{ mt: 6 }}>
        <Typography variant="h6" sx={{ color: 'white', mb: 3, fontWeight: 'bold' }}>
          Platform Overview
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
              <CardContent>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                  Total Orders
                </Typography>
                <Typography variant="h4" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                  0
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
              <CardContent>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                  Total Revenue
                </Typography>
                <Typography variant="h4" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                  $0.00
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
              <CardContent>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                  Active Vendors
                </Typography>
                <Typography variant="h4" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                  0
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
              <CardContent>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                  Platform Fee (8%)
                </Typography>
                <Typography variant="h4" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                  $0.00
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Admin Notes */}
      <Box sx={{ mt: 6 }}>
        <Card sx={{ backgroundColor: '#2d3748', color: 'white', borderLeft: '4px solid #ff6f00' }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', color: '#ff6f00' }}>
              📋 Admin Responsibilities Summary
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.8 }}>
              As an administrator, you are responsible for maintaining the integrity and smooth operation of the TrustMart platform. 
              This includes monitoring all transactions, managing vendor relationships, ensuring compliance with platform policies, 
              resolving disputes fairly, maintaining security standards, and analyzing platform performance metrics to drive continuous improvement.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
};

export default AdminDashboard;
