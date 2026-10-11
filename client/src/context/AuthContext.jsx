import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initUser() {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.getMe();
        setUser(data.user);
      } catch (err) {
        console.warn('Session expired or invalid token', err);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    initUser();
  }, []);

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (form) => {
    const data = await api.register(form);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      return data.user;
    } catch (err) {
      logout();
    }
  };

  // Handy one-click login for demonstration / evaluation
  const quickLogin = async (role) => {
    const emails = {
      buyer: 'buyer@emarket.test',
      seller: 'seller@emarket.test',
      admin: 'admin@emarket.test',
    };
    return login(emails[role] || 'buyer@emarket.test', 'Password123');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isSeller: user?.role === 'seller',
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshProfile,
        quickLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
