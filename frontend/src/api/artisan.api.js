import api from './client';

export const getCategories = async (params = {}) => {
  return api.get('/categories', { params });
};

export const searchArtisans = async (params = {}) => {
  return api.get('/artisans', { params });
};

export const getArtisanById = async (id) => {
  return api.get(`/artisans/${id}`);
};

export const getMyArtisanProfile = async () => {
  return api.get('/artisans/me');
};

export const updateMyArtisanProfile = async (data) => {
  return api.patch('/artisans/me', data);
};

export const uploadPortfolioImage = async (formData) => {
  return api.post('/artisans/me/portfolio', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const deletePortfolioImage = async (id) => {
  return api.delete(`/artisans/me/portfolio/${id}`);
};

export const uploadCertificate = async (formData) => {
  return api.post('/artisans/me/certificates', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getArtisanReviews = async (id, params = {}) => {
  return api.get(`/artisans/${id}/reviews`, { params });
};
