import api from './client';

export const getArtisanAvailability = async (id, date) => {
  return api.get(`/artisans/${id}/availability`, { params: { date } });
};

export const getMyAvailability = async () => {
  return api.get('/artisans/me/availability');
};

export const updateWeeklySlots = async (slots) => {
  return api.put('/artisans/me/availability/slots', { slots });
};

export const createDateExclusion = async (data) => {
  return api.post('/artisans/me/availability/exclusions', data);
};

export const deleteDateExclusion = async (id) => {
  return api.delete(`/artisans/me/availability/exclusions/${id}`);
};

export const createBooking = async (data) => {
  return api.post('/bookings', data);
};

export const getBookings = async (params = {}) => {
  return api.get('/bookings', { params });
};

export const getBookingById = async (id) => {
  return api.get(`/bookings/${id}`);
};

export const updateBookingStatus = async (id, statusData) => {
  return api.patch(`/bookings/${id}/status`, statusData);
};

export const deleteBooking = async (id) => {
  return api.delete(`/bookings/${id}`);
};

// ==========================================
// CHAT / MESSAGES
// ==========================================
export const getBookingMessages = async (id, params = {}) => {
  return api.get(`/bookings/${id}/messages`, { params });
};

export const sendBookingMessage = async (id, data) => {
  return api.post(`/bookings/${id}/messages`, data);
};

export const markBookingMessagesAsRead = async (id) => {
  return api.patch(`/bookings/${id}/messages/read`);
};

// ==========================================
// PAYMENTS (SIMULATED)
// ==========================================
export const initiatePayment = async (id, data) => {
  return api.post(`/bookings/${id}/payments/initiate`, data);
};

export const confirmCashPayment = async (id, data = {}) => {
  return api.post(`/bookings/${id}/payments/confirm-cash`, data);
};

export const getBookingPayment = async (id) => {
  return api.get(`/bookings/${id}/payment`);
};

// ==========================================
// REVIEWS
// ==========================================
export const createBookingReview = async (id, data) => {
  return api.post(`/bookings/${id}/reviews`, data);
};

