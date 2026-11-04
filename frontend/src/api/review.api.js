import api from './client';

export const replyReview = async (id, data) => {
  return api.post(`/reviews/${id}/reply`, data);
};

export const hideReview = async (id, data) => {
  return api.patch(`/reviews/${id}/hide`, data);
};
