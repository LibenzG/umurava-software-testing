import api from './client';

export const getNotifications = async () => {
  return api.get('/notifications');
};

export const markNotificationRead = async (id) => {
  return api.patch(`/notifications/${id}/read`);
};

export const markAllNotificationsRead = async () => {
  return api.patch('/notifications/read-all');
};
