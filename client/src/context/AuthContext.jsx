import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('crm_token'));
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // ─── Theme Management (global, avoids remount loss) ──────────────────────
  const getInitialTheme = () => {
    const saved = localStorage.getItem('crm_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  };

  const [isDark, setIsDark] = useState(getInitialTheme);

  // Apply dark class on <html> every time isDark changes
  useEffect(() => {
    const html = document.documentElement;
    if (isDark) {
      html.classList.add('dark');
      localStorage.setItem('crm_theme', 'dark');
    } else {
      html.classList.remove('dark');
      localStorage.setItem('crm_theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(prev => !prev);
  // ─────────────────────────────────────────────────────────────────────────

  // Trigger custom toast notification
  const showToast = (message, type = 'success', duration = 4000) => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, duration);
  };

  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await api.get('/auth/profile');
        if (response.data.success) {
          setUser(response.data.user);
        } else {
          logout();
        }
      } catch (error) {
        console.error('Error loading initial profile:', error);
        logout();
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  // Login handler
  const login = async (email, password) => {
    try {
      setLoading(true);
      const response = await api.post('/auth/login', { email, password });

      if (response.data.success) {
        const { token: userToken, user: userData } = response.data;
        localStorage.setItem('crm_token', userToken);
        localStorage.setItem('crm_user', JSON.stringify(userData));
        setToken(userToken);
        setUser(userData);
        showToast(`Welcome back, ${userData.name}!`, 'success');
        return { success: true };
      }
    } catch (error) {
      console.error('Login error in AuthContext:', error);
      const msg = error.response?.data?.message || 'Login failed. Please check your credentials.';
      showToast(msg, 'danger');
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    setToken(null);
    setUser(null);
    showToast('Logged out successfully', 'info');
  };

  // Profile update handler
  const updateLocalUser = (updatedUserData) => {
    setUser(updatedUserData);
    localStorage.setItem('crm_user', JSON.stringify(updatedUserData));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        login,
        logout,
        updateLocalUser,
        toast,
        showToast,
        setToast,
        isDark,
        toggleTheme,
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
