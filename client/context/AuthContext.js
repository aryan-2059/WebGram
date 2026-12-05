'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const savedToken = localStorage.getItem('webgram_token');
    const savedTheme = localStorage.getItem('webgram_theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');

    if (savedToken) {
      setToken(savedToken);
      fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => {
          setUser(data.user);
          if (data.user?.theme) {
            setTheme(data.user.theme);
            localStorage.setItem('webgram_theme', data.user.theme);
            document.documentElement.classList.toggle('dark', data.user.theme === 'dark');
          }
        })
        .catch(() => {
          localStorage.removeItem('webgram_token');
          setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const loginSuccess = (newToken, newUser) => {
    localStorage.setItem('webgram_token', newToken);
    setToken(newToken);
    setUser(newUser);
    if (newUser?.theme) {
      setTheme(newUser.theme);
      localStorage.setItem('webgram_theme', newUser.theme);
      document.documentElement.classList.toggle('dark', newUser.theme === 'dark');
    }
  };

  const logout = () => {
    localStorage.removeItem('webgram_token');
    setToken(null);
    setUser(null);
  };

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('webgram_theme', nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');

    if (token) {
      try {
        const res = await fetch(`${API_URL}/api/users/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ theme: nextTheme }),
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } catch {}
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, token, loading, theme, toggleTheme, loginSuccess, logout, API_URL }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
