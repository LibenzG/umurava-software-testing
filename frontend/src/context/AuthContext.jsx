import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const getRoleDashboardUrl = (role) => {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'ARTISAN':
      return '/artisan/dashboard';
    case 'CLIENT':
    default:
      return '/dashboard';
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('umurava_token'));
  const [loading, setLoading] = useState(true);

  // Auto-load and re-verify user credentials on application mount / refresh
  useEffect(() => {
    const fetchCurrentUser = async () => {
      const storedToken = localStorage.getItem('umurava_token');
      if (!storedToken) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        if (response.success && response.data?.user) {
          setUser(response.data.user);
          localStorage.setItem('umurava_user', JSON.stringify(response.data.user));
        } else {
          logout();
        }
      } catch (err) {
        console.error('Failed to authenticate stored token:', err.message || err);
        logout();
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  const login = (authToken, userData) => {
    setToken(authToken);
    setUser(userData);
    localStorage.setItem('umurava_token', authToken);
    localStorage.setItem('umurava_user', JSON.stringify(userData));
    return getRoleDashboardUrl(userData.role);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('umurava_token');
    localStorage.removeItem('umurava_user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('umurava_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        role: user?.role || null,
        loading,
        login,
        logout,
        updateUser,
        getRoleDashboardUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
