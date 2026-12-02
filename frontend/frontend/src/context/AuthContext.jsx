import React, { createContext, useState, useContext, useCallback, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

const read = () => {
  try { return JSON.parse(localStorage.getItem('pm_user')); } catch (e) { return null; }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (localStorage.getItem('pm_token') ? read() : null));

  const store = (data) => {
    localStorage.setItem('pm_token', data.token);
    localStorage.setItem('pm_user', JSON.stringify(data.user));
    setUser(data.user);
  };
  const login = async (email, password) => store((await api.post('/auth/login', { email, password })).data);
  const register = async (payload) => store((await api.post('/auth/register', payload)).data);
  const updateUser = (u, token) => store({ user: u, token: token || localStorage.getItem('pm_token') });

  const logout = useCallback(() => {
    api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('pm_token');
    localStorage.removeItem('pm_user');
    setUser(null);
  }, []);

  // An expired or invalid token (401 from the API) signs the user out
  useEffect(() => {
    const id = api.interceptors.response.use((r) => r, (err) => {
      const url = err.config?.url || '';
      if (err.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/password')) {
        localStorage.removeItem('pm_token');
        localStorage.removeItem('pm_user');
        setUser(null);
      }
      return Promise.reject(err);
    });
    return () => api.interceptors.response.eject(id);
  }, []);

  return <AuthContext.Provider value={{ user, login, register, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
