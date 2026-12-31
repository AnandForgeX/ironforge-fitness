import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/me');
      if (data.authenticated && data.user) {
        setUser(data.user);
        setMember(data.member || null);
      } else {
        setUser(null);
        setMember(null);
      }
    } catch {
      setUser(null);
      setMember(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email, password) => {
    const data = await api.post('/api/auth/login', { email, password });
    await refreshAuth();
    return data;
  };

  const register = async (payload) => {
    const data = await api.post('/api/auth/register', payload);
    await refreshAuth();
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout', {});
    } finally {
      setUser(null);
      setMember(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, member, loading, login, register, logout, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
