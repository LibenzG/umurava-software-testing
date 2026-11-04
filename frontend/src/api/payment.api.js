import api from './client';

export const getPaymentHistory = async (params = {}) => {
  return api.get('/payments', { params });
};
