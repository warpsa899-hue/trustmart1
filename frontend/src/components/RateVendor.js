import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Rating,
  TextField,
  Button,
  Box,
  Avatar,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Star as StarIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

const RateVendor = ({ open, onClose, vendor, order, onRatingSubmitted }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    if (!isSubmitting) {
      setRating(0);
      setComment('');
      setError('');
      onClose();
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');

      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_BASE_URL}/vendors/${vendor._id || vendor.id}/ratings`,
        {
          value: rating,
          comment: comment.trim(),
          orderId: order._id || order.id,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Call callback if provided
      if (onRatingSubmitted) {
        onRatingSubmitted(response.data.rating);
      }

      // Close the dialog
      handleClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to submit rating. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const ratingLabels = {
    1: 'Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Very Good',
    5: 'Excellent',
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: '#2d3748',
          color: 'white',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          pb: 1,
        }}
      >
        <Avatar
          sx={{
            backgroundColor: '#ff6f00',
            width: 48,
            height: 48,
            fontSize: 20,
            fontWeight: 'bold',
          }}
        >
          {vendor?.name?.charAt(0)?.toUpperCase() || 'V'}
        </Avatar>
        <Box>
          <Typography variant="h6" component="div">
            Rate {vendor?.name || 'Vendor'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            How was your experience with this vendor?
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        {error && (
          <Alert
            severity="error"
            sx={{
              mb: 3,
              backgroundColor: 'rgba(244, 67, 54, 0.1)',
              color: '#f44336',
              '& .MuiAlert-icon': { color: '#f44336' },
            }}
          >
            {error}
          </Alert>
        )}

        <Box sx={{ mb: 3, textAlign: 'center' }}>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Your Rating
          </Typography>
          <Rating
            value={rating}
            onChange={(event, newValue) => {
              setRating(newValue);
              setError('');
            }}
            size="large"
            sx={{
              '& .MuiRating-iconFilled': {
                color: '#ff6f00',
              },
              '& .MuiRating-iconEmpty': {
                color: 'rgba(255,255,255,0.3)',
              },
              '& .MuiRating-iconHover': {
                color: '#ff8f00',
              },
            }}
          />
          {rating > 0 && (
            <Typography
              variant="body2"
              sx={{ mt: 1, color: '#ff6f00', fontWeight: 'bold' }}
            >
              {ratingLabels[rating]}
            </Typography>
          )}
        </Box>

        <TextField
          fullWidth
          multiline
          rows={3}
          placeholder="Share your experience (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          inputProps={{ maxLength: 500 }}
          sx={{
            '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
            '& .MuiOutlinedInput-root': {
              color: 'white',
              '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
              '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
              '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
            },
          }}
        />

        <Typography
          variant="caption"
          sx={{
            display: 'block',
            textAlign: 'right',
            mt: 1,
            color: 'rgba(255,255,255,0.6)',
          }}
        >
          {comment.length}/500
        </Typography>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button
          onClick={handleClose}
          disabled={isSubmitting}
          sx={{ color: 'rgba(255,255,255,0.7)' }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={isSubmitting || rating === 0}
          sx={{
            backgroundColor: '#ff6f00',
            '&:hover': { backgroundColor: '#e65100' },
            '&:disabled': { backgroundColor: 'rgba(255,255,255,0.12)' },
          }}
        >
          {isSubmitting ? (
            <CircularProgress size={20} color="inherit" />
          ) : (
            'Submit Rating'
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RateVendor;