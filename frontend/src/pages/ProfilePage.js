import React from 'react';
import { Container, Typography, Box, Card, CardContent } from '@mui/material';
import { useSelector } from 'react-redux';

const ProfilePage = () => {
  const { user } = useSelector(state => state.auth);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ color: 'white', mb: 4 }}>
        My Profile
      </Typography>

      <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Account Information
          </Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Name:</strong> {user?.name || 'N/A'}
          </Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Email:</strong> {user?.email || 'N/A'}
          </Typography>
          <Typography variant="body1" sx={{ mb: 1 }}>
            <strong>Role:</strong> {user?.role || 'user'}
          </Typography>
        </CardContent>
      </Card>
    </Container>
  );
};

export default ProfilePage;
