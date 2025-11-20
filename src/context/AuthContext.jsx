/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const serialized = localStorage.getItem('user');
    return serialized ? JSON.parse(serialized) : null;
  } catch (error) {
    console.warn('Unable to parse stored user', error);
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const persistAuth = useCallback((nextUser, nextToken) => {
    if (nextToken) {
      localStorage.setItem('token', nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      localStorage.setItem('user', JSON.stringify(nextUser));
      setUser(nextUser);
    }
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return null;
    }

    try {
      setError(null);
      const data = await api.get('/auth/verify');
      persistAuth(data.user, token);
      setLoading(false);
      return data.user;
    } catch (err) {
      console.error('Failed to refresh user', err);
      clearAuth();
      setLoading(false);
      return null;
    }
  }, [token, persistAuth, clearAuth]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Listen for storage updates
  useEffect(() => {
    const handleStorageChange = () => {
      const updatedUser = readStoredUser();
      if (updatedUser) {
        setUser(updatedUser);
      }
    };

    // Listen for storage events
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('localStorageUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('localStorageUpdated', handleStorageChange);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setError(null);
    const data = await api.post('/auth/login', { email, password });
    persistAuth(data.user, data.token);
    return data.user;
  }, [persistAuth]);

  const register = useCallback(async (username, email, password) => {
    setError(null);
    const data = await api.post('/auth/register', { username, email, password });
    persistAuth(data.user, data.token);
    return data.user;
  }, [persistAuth]);

  const logout = useCallback(() => {
    clearAuth();
  }, [clearAuth]);

  const updateUser = useCallback((nextUser) => {
    if (!nextUser) return;
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    error,
    login,
    register,
    logout,
    refreshUser,
    updateUser,
    setLoading
  }), [user, token, loading, error, login, register, logout, refreshUser, updateUser, setLoading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
