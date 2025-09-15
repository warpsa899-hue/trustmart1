import React from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  Paper,
  Divider,
} from '@mui/material';
import {
  Security as SecurityIcon,
  Payment as PaymentIcon,
  Verified as VerifiedIcon,
  TrendingUp as TrendingUpIcon,
} from '@mui/icons-material';

const AboutPage = () => {
  const features = [
    {
      icon: <SecurityIcon sx={{ fontSize: 48, color: '#ff6f00' }} />,
      title: 'Safe & Secure',
      description: 'Payments are held safely until delivery is confirmed',
    },
    {
      icon: <PaymentIcon sx={{ fontSize: 48, color: '#ff6f00' }} />,
      title: 'Escrow System',
      description: 'Fair and timely payments for vendors once products are delivered',
    },
    {
      icon: <VerifiedIcon sx={{ fontSize: 48, color: '#ff6f00' }} />,
      title: 'Trust & Transparency',
      description: 'Building trust between buyers and vendors through transparent processes',
    },
    {
      icon: <TrendingUpIcon sx={{ fontSize: 48, color: '#ff6f00' }} />,
      title: 'Sustainable Growth',
      description: '8% commission system that supports platform operations',
    },
  ];

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Typography variant="h2" sx={{ color: '#ff6f00', fontWeight: 'bold', mb: 2 }}>
          🛒 About Us — TrustMart
        </Typography>
        <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.8)', maxWidth: '800px', mx: 'auto' }}>
          An innovative multi-vendor e-commerce marketplace solving trust and transparency problems in online commerce
        </Typography>
      </Box>

      {/* Main Content */}
      <Grid container spacing={4}>
        {/* Introduction */}
        <Grid item xs={12} md={8}>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white', height: '100%' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h4" sx={{ color: '#ff6f00', mb: 3, fontWeight: 'bold' }}>
                Our Story
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, lineHeight: 1.8 }}>
                TrustMart is an innovative multi-vendor e-commerce marketplace developed by{' '}
                <strong>Thapelo Lekhuane</strong> and <strong>Cyc Acres</strong> in 2025. 
                The project began conceptualization in 2024, with active development commencing in February 2025.
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, lineHeight: 1.8 }}>
                We are solving a trust and transparency problem in online marketplaces:
              </Typography>
              <Box sx={{ ml: 2, mb: 3 }}>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  • <strong>Buyers</strong> often worry whether their money is safe before receiving goods.
                </Typography>
                <Typography variant="body1">
                  • <strong>Vendors</strong> struggle with delayed or unfair payments.
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Stats */}
        <Grid item xs={12} md={4}>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white', height: '100%' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h5" sx={{ color: '#ff6f00', mb: 3, fontWeight: 'bold' }}>
                Project Timeline
              </Typography>
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" sx={{ color: '#4caf50', mb: 1 }}>
                  2024
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Conceptualization phase
                </Typography>
              </Box>
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" sx={{ color: '#4caf50', mb: 1 }}>
                  February 2025
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Active development begins
                </Typography>
              </Box>
              <Box>
                <Typography variant="h6" sx={{ color: '#4caf50', mb: 1 }}>
                  Present
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Live platform serving users
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Our Solution */}
        <Grid item xs={12}>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h4" sx={{ color: '#ff6f00', mb: 3, fontWeight: 'bold', textAlign: 'center' }}>
                Our Solution
              </Typography>
              <Typography variant="body1" sx={{ mb: 4, textAlign: 'center', fontSize: '1.2rem', lineHeight: 1.8 }}>
                TrustMart integrates an escrow-based payment system that ensures:
              </Typography>

              <Grid container spacing={4}>
                {features.map((feature, index) => (
                  <Grid item xs={12} md={6} lg={3} key={index}>
                    <Paper sx={{ p: 3, backgroundColor: 'rgba(255,255,255,0.05)', textAlign: 'center', height: '100%' }}>
                      <Box sx={{ mb: 2 }}>
                        {feature.icon}
                      </Box>
                      <Typography variant="h6" sx={{ color: 'white', mb: 2, fontWeight: 'bold' }}>
                        {feature.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.6 }}>
                        {feature.description}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Benefits */}
        <Grid item xs={12}>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h4" sx={{ color: '#ff6f00', mb: 3, fontWeight: 'bold', textAlign: 'center' }}>
                Benefits for Everyone
              </Typography>
              
              <Grid container spacing={4}>
                <Grid item xs={12} md={4}>
                  <Box sx={{ textAlign: 'center', p: 3 }}>
                    <Typography variant="h5" sx={{ color: '#4caf50', mb: 2, fontWeight: 'bold' }}>
                      For Buyers
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 2 }}>
                      Payments are held safely until delivery is confirmed.
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Shop with confidence knowing your money is protected throughout the entire purchase process.
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} md={4}>
                  <Box sx={{ textAlign: 'center', p: 3 }}>
                    <Typography variant="h5" sx={{ color: '#2196f3', mb: 2, fontWeight: 'bold' }}>
                      For Vendors
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 2 }}>
                      Guaranteed fair and timely payments once products are delivered.
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Focus on providing great products and service while we handle secure payment processing.
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} md={4}>
                  <Box sx={{ textAlign: 'center', p: 3 }}>
                    <Typography variant="h5" sx={{ color: '#ff6f00', mb: 2, fontWeight: 'bold' }}>
                      For Platform
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 2 }}>
                      Sustainable growth through an 8% commission system.
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Our commission supports platform operations and continuous improvement for all users.
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Technology Stack */}
        <Grid item xs={12}>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h4" sx={{ color: '#ff6f00', mb: 3, fontWeight: 'bold', textAlign: 'center' }}>
                Built with Modern Technology
              </Typography>
              <Typography variant="body1" sx={{ mb: 4, textAlign: 'center', lineHeight: 1.8 }}>
                By combining modern technologies (Node.js, Express, MongoDB, React, Tailwind, secure APIs), 
                TrustMart delivers a secure, scalable, and user-friendly marketplace where vendors, users, 
                and admins collaborate in a fair digital ecosystem.
              </Typography>
              
              <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
                {['Node.js', 'Express', 'MongoDB', 'React', 'Tailwind CSS', 'Stripe', 'JWT', 'REST APIs'].map((tech) => (
                  <Paper 
                    key={tech} 
                    sx={{ 
                      p: 1, 
                      px: 2, 
                      backgroundColor: 'rgba(255,255,255,0.1)', 
                      color: 'white',
                      borderRadius: '20px'
                    }}
                  >
                    <Typography variant="body2">{tech}</Typography>
                  </Paper>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default AboutPage;
