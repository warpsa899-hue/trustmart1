import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Link as MuiLink,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Lock as LockIcon,
  Visibility,
  VisibilityOff,
  CheckCircle as CheckCircleIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { login } from '../store/authSlice';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  
  const token = searchParams.get('token');
  const email = searchParams.get('email');
  
  const { register, handleSubmit, formState: { errors }, watch } = useForm();
  const password = watch('password');

  useEffect(() => {
    if (!token || !email) {
      setError('Invalid or missing reset token. Please request a new password reset.');
    }
  }, [token, email]);

  const onSubmit = async (data) => {
    try {
      setIsLoading(true);
      setError('');
      setMessage('');
      
      const response = await axios.post(`${API_BASE_URL}/auth/reset-password`, {
        token,
        email,
        newPassword: data.password
      });
      
      setResetSuccess(true);
      setMessage('Password reset successful! You are now logged in.');
      
      // Auto-login the user
      dispatch(login({
        token: response.data.token,
        user: response.data.user
      }));
      
      // Redirect to dashboard or home after a delay
      setTimeout(() => {
        navigate('/');
      }, 2000);
      
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleToggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  if (!token || !email) {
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
          <LockIcon sx={{ fontSize: 60, color: '#f44336', mb: 2 }} />
          <Typography component="h1" variant="h4" sx={{ mb: 2, fontWeight: 'bold' }}>
            Invalid Reset Link
          </Typography>
          <Typography variant="body1" sx={{ mb: 4, color: 'rgba(255,255,255,0.8)' }}>
            This password reset link is invalid or has expired.
          </Typography>
          <MuiLink
            component={Link}
            to="/forgot-password"
            sx={{ 
              color: '#ff6f00', 
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' }
            }}
          >
            Request a new password reset
          </MuiLink>
        </Paper>
      </Container>
    );
  }

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 8 }}>
      <Paper 
        elevation={6}
        sx={{ 
          p: 4, 
          backgroundColor: '#1a237e', 
          color: 'white',
          borderRadius: 2
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {resetSuccess ? (
            <CheckCircleIcon sx={{ fontSize: 60, color: '#4caf50', mb: 2 }} />
          ) : (
            <LockIcon sx={{ fontSize: 60, color: '#ff6f00', mb: 2 }} />
          )}
          
          <Typography component="h1" variant="h4" sx={{ mb: 1, fontWeight: 'bold' }}>
            {resetSuccess ? 'Password Reset Complete' : 'Reset Password'}
          </Typography>
          
          <Typography variant="body1" sx={{ mb: 4, color: 'rgba(255,255,255,0.8)', textAlign: 'center' }}>
            {resetSuccess 
              ? 'Your password has been successfully reset. You are now logged in.'
              : `Enter your new password for ${email}`
            }
          </Typography>

          {error && (
            <Alert 
              severity="error" 
              sx={{ 
                width: '100%', 
                mb: 3,
                backgroundColor: 'rgba(244, 67, 54, 0.1)',
                color: '#f44336',
                '& .MuiAlert-icon': { color: '#f44336' }
              }}
            >
              {error}
            </Alert>
          )}

          {message && (
            <Alert 
              severity="success" 
              sx={{ 
                width: '100%', 
                mb: 3,
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                color: '#4caf50',
                '& .MuiAlert-icon': { color: '#4caf50' }
              }}
            >
              {message}
            </Alert>
          )}

          {!resetSuccess && (
            <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 1, width: '100%' }}>
              <TextField
                margin="normal"
                required
                fullWidth
                type={showPassword ? 'text' : 'password'}
                id="password"
                label="New Password"
                autoFocus
                {...register('password', {
                  required: 'Password is required',
                  minLength: {
                    value: 6,
                    message: 'Password must be at least 6 characters'
                  }
                })}
                error={!!errors.password}
                helperText={errors.password?.message}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={handleTogglePasswordVisibility}
                        sx={{ color: 'rgba(255,255,255,0.7)' }}
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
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

              <TextField
                margin="normal"
                required
                fullWidth
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                label="Confirm New Password"
                {...register('confirmPassword', {
                  required: 'Please confirm your password',
                  validate: value => value === password || 'Passwords do not match'
                })}
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword?.message}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={handleToggleConfirmPasswordVisibility}
                        sx={{ color: 'rgba(255,255,255,0.7)' }}
                      >
                        {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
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
              
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={isLoading}
                sx={{
                  mt: 3,
                  mb: 2,
                  py: 1.5,
                  backgroundColor: '#ff6f00',
                  '&:hover': { backgroundColor: '#e65100' },
                  '&:disabled': { backgroundColor: 'rgba(255,255,255,0.12)' }
                }}
              >
                {isLoading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Reset Password'
                )}
              </Button>
            </Box>
          )}

          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <MuiLink
              component={Link}
              to="/login"
              sx={{ 
                color: '#ff6f00', 
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                '&:hover': { textDecoration: 'underline' }
              }}
            >
              <ArrowBackIcon sx={{ fontSize: 16 }} />
              Back to Login
            </MuiLink>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default ResetPasswordPage;