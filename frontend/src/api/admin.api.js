import api from './client';

export const getAdminStats = async () => {
  return api.get('/admin/stats');
};

export const getArtisansQueue = async (params = {}) => {
  return api.get('/admin/artisans', { params });
};

export const verifyArtisan = async (id, data) => {
  return api.patch(`/admin/artisans/${id}/verify`, data);
};

export const verifyCertificate = async (id, data) => {
  return api.patch(`/admin/certificates/${id}/verify`, data);
};

export const getUsersList = async (params = {}) => {
  return api.get('/admin/users', { params });
};

export const updateUserStatus = async (id, data) => {
  return api.patch(`/admin/users/${id}/status`, data);
};

export const getAdminReviews = async (params = {}) => {
  return api.get('/admin/reviews', { params });
};

export const moderateReview = async (id, data) => {
  return api.patch(`/reviews/${id}/hide`, data);
};

export const getCategories = async (params = {}) => {
  return api.get('/categories', { params });
};

export const createCategory = async (data) => {
  return api.post('/categories', data);
};

export const updateCategory = async (id, data) => {
  return api.patch(`/categories/${id}`, data);
};

export const deleteCategory = async (id) => {
  return api.delete(`/categories/${id}`);
};
