import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Grid,
  Stepper,
  Step,
  StepLabel,
  StepContent,
} from '@mui/material';
import {
  Store as StoreIcon,
  Business as BusinessIcon,
  ContactMail as ContactIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

const steps = [
  'Business Information',
  'Contact Details',
  'Account Setup',
];

const VendorRegistrationPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector(state => state.auth);
  
  const [activeStep, setActiveStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const { register, handleSubmit, formState: { errors } } = useForm();

  // Redirect if not authenticated
  React.useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) {
    return null;
  }

  const onSubmit = async (data) => {
    try {
      setIsLoading(true);
      setError('');
      
      const vendorData = {
        name: data.businessName,
        description: data.description,
        contactEmail: data.contactEmail || user.email,
        contactPhone: data.contactPhone,
        address: {
          street: data.street,
          city: data.city,
          state: data.state,
          postalCode: data.postalCode,
          country: data.country || 'South Africa',
        },
        businessType: data.businessType,
        taxNumber: data.taxNumber,
      };
      
      await axios.post(`${API_BASE_URL}/vendors`, vendorData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      setSuccess(true);
      setTimeout(() => {
        navigate('/vendor-dashboard');
      }, 2000);
      
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create vendor account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  if (success) {
    return (
      <Container component="main" maxWidth="sm" sx={{ py: 8 }}>
        <Paper 
          elevation={6}
          sx={{ 
            p: 4, 
            backgroundColor: '#1a237e', 
            color: 'white',
            borderRadius: 2,
            textAlign: 'center'
          }}
        >
          <CheckIcon sx={{ fontSize: 80, color: '#4caf50', mb: 3 }} />
          <Typography variant="h4" sx={{ mb: 2, fontWeight: 'bold' }}>
            Congratulations!
          </Typography>
          <Typography variant="body1" sx={{ mb: 3, color: 'rgba(255,255,255,0.8)' }}>
            Your vendor account has been created successfully. You will be redirected to your vendor dashboard shortly.
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Button
              variant="contained"
              onClick={() => navigate('/vendor-dashboard')}
              sx={{
                backgroundColor: '#ff6f00',
                '&:hover': { backgroundColor: '#e65100' },
                mb: 2
              }}
            >
              Go to Dashboard Now
            </Button>
            <CircularProgress sx={{ color: '#ff6f00' }} />
          </Box>
        </Paper>
      </Container>
    );
  }

  return (
    <Container component="main" maxWidth="md" sx={{ py: 4 }}>
      <Paper 
        elevation={6}
        sx={{ 
          p: 4, 
          backgroundColor: '#1a237e', 
          color: 'white',
          borderRadius: 2
        }}
      >
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <StoreIcon sx={{ fontSize: 60, color: '#ff6f00', mb: 2 }} />
          <Typography component="h1" variant="h4" sx={{ mb: 1, fontWeight: 'bold' }}>
            Become a Vendor
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)' }}>
            Join TrustMart and start selling your products to customers worldwide
          </Typography>
        </Box>

        {error && (
          <Alert 
            severity="error" 
            sx={{ 
              mb: 3,
              backgroundColor: 'rgba(244, 67, 54, 0.1)',
              color: '#f44336',
              '& .MuiAlert-icon': { color: '#f44336' }
            }}
          >
            {error}
          </Alert>
        )}

        <Stepper activeStep={activeStep} orientation="vertical">
          {steps.map((label, index) => (
            <Step key={label}>
              <StepLabel sx={{ color: 'white' }}>{label}</StepLabel>
              <StepContent>
                <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 2 }}>
                  {activeStep === 0 && (
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <TextField
                          required
                          fullWidth
                          label="Business Name"
                          {...register('businessName', {
                            required: 'Business name is required',
                            minLength: {
                              value: 2,
                              message: 'Business name must be at least 2 characters'
                            }
                          })}
                          error={!!errors.businessName}
                          helperText={errors.businessName?.message}
                          InputProps={{
                            startAdornment: <BusinessIcon sx={{ color: 'rgba(255,255,255,0.7)', mr: 1 }} />,
                            style: { color: 'white' }
                          }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          required
                          fullWidth
                          multiline
                          rows={4}
                          label="Business Description"
                          {...register('description', {
                            required: 'Business description is required',
                            minLength: {
                              value: 50,
                              message: 'Description must be at least 50 characters'
                            }
                          })}
                          error={!!errors.description}
                          helperText={errors.description?.message}
                          InputProps={{
                            style: { color: 'white' }
                          }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          required
                          fullWidth
                          label="Business Type"
                          placeholder="e.g., Electronics, Fashion, Food"
                          {...register('businessType', {
                            required: 'Business type is required'
                          })}
                          error={!!errors.businessType}
                          helperText={errors.businessType?.message}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Tax Number (Optional)"
                          {...register('taxNumber')}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                    </Grid>
                  )}

                  {activeStep === 1 && (
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          required
                          fullWidth
                          label="Contact Email"
                          type="email"
                          defaultValue={user.email}
                          {...register('contactEmail', {
                            required: 'Contact email is required',
                            pattern: {
                              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                              message: 'Invalid email address'
                            }
                          })}
                          error={!!errors.contactEmail}
                          helperText={errors.contactEmail?.message}
                          InputProps={{
                            startAdornment: <ContactIcon sx={{ color: 'rgba(255,255,255,0.7)', mr: 1 }} />,
                            style: { color: 'white' }
                          }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          required
                          fullWidth
                          label="Contact Phone"
                          {...register('contactPhone', {
                            required: 'Contact phone is required'
                          })}
                          error={!!errors.contactPhone}
                          helperText={errors.contactPhone?.message}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          required
                          fullWidth
                          label="Street Address"
                          {...register('street', {
                            required: 'Street address is required'
                          })}
                          error={!!errors.street}
                          helperText={errors.street?.message}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          required
                          fullWidth
                          label="City"
                          {...register('city', {
                            required: 'City is required'
                          })}
                          error={!!errors.city}
                          helperText={errors.city?.message}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          required
                          fullWidth
                          label="State/Province"
                          {...register('state', {
                            required: 'State/Province is required'
                          })}
                          error={!!errors.state}
                          helperText={errors.state?.message}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          required
                          fullWidth
                          label="Postal Code"
                          {...register('postalCode', {
                            required: 'Postal code is required'
                          })}
                          error={!!errors.postalCode}
                          helperText={errors.postalCode?.message}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Country"
                          defaultValue="South Africa"
                          {...register('country')}
                          InputProps={{ style: { color: 'white' } }}
                          sx={{
                            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                            },
                          }}
                        />
                      </Grid>
                    </Grid>
                  )}

                  {activeStep === 2 && (
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <StoreIcon sx={{ fontSize: 80, color: '#ff6f00', mb: 3 }} />
                      <Typography variant="h5" sx={{ mb: 2, color: 'white' }}>
                        Ready to Start Selling?
                      </Typography>
                      <Typography variant="body1" sx={{ mb: 4, color: 'rgba(255,255,255,0.8)' }}>
                        Review your information and click "Create Vendor Account" to complete your registration.
                      </Typography>
                      
                      <Button
                        type="submit"
                        variant="contained"
                        size="large"
                        disabled={isLoading}
                        startIcon={<StoreIcon />}
                        sx={{
                          py: 1.5,
                          px: 4,
                          backgroundColor: '#ff6f00',
                          '&:hover': { backgroundColor: '#e65100' },
                          '&:disabled': { backgroundColor: 'rgba(255,255,255,0.12)' }
                        }}
                      >
                        {isLoading ? (
                          <CircularProgress size={24} color="inherit" />
                        ) : (
                          'Create Vendor Account'
                        )}
                      </Button>
                    </Box>
                  )}

                  {activeStep < 2 && (
                    <Box sx={{ mt: 3 }}>
                      <Button
                        variant="contained"
                        onClick={handleNext}
                        sx={{
                          mr: 1,
                          backgroundColor: '#ff6f00',
                          '&:hover': { backgroundColor: '#e65100' }
                        }}
                      >
                        Next
                      </Button>
                      <Button
                        disabled={activeStep === 0}
                        onClick={handleBack}
                        sx={{ color: 'rgba(255,255,255,0.7)' }}
                      >
                        Back
                      </Button>
                    </Box>
                  )}
                </Box>
              </StepContent>
            </Step>
          ))}
        </Stepper>
      </Paper>
    </Container>
  );
};

export default VendorRegistrationPage;
