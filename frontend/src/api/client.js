import axios from 'axios';

/**
 * Centralized Axios client instance for Umurava
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Attach JWT Token if present in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('umurava_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Standardize error unwrapping and handle 401 unauthorized
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const errorPayload = error.response?.data || {
      success: false,
      message: error.message || 'Network error occurred. Please check your connection.',
    };

    // If 401 Unauthorized, automatically clear token and redirect to login
    if (status === 401) {
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
        localStorage.removeItem('umurava_token');
        localStorage.removeItem('umurava_user');
        window.location.href = '/login?expired=1';
      }
    }

    return Promise.reject(errorPayload);
  }
);

export default api;
