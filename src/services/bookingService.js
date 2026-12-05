import api from './api';

export const bookingService = {
  // Get user's bookings
  getMyBookings: (params) => api.get('/bookings/my', { params }),

  // Get booking by ID
  getBookingById: (id) => api.get(`/bookings/${id}`),

  // Create new booking
  createBooking: (data) => api.post('/bookings', data),

  // Initialize Midtrans payment gateway
  createGatewayPayment: (bookingId) => api.post(`/payments/${bookingId}/gateway`),
};
