import { createContext, useCallback, useContext, useState } from 'react';
import api from '../api/api';

const AuthContext = createContext(null);

const USER_KEY = 'medislot_user';
const TOKEN_KEY = 'medislot_token';

const readStoredUser = () => {
  try {
    const stored =
      localStorage.getItem(USER_KEY) || localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

const readStoredToken = () => {
  return (
    localStorage.getItem(TOKEN_KEY) ||
    localStorage.getItem('token') ||
    ''
  );
};

const saveSession = (user, token) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', token);
};

const clearSession = () => {
  [USER_KEY, TOKEN_KEY, 'user', 'token', 'authToken'].forEach((k) =>
    localStorage.removeItem(k)
  );
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(readStoredToken);
  const [loading, setLoading] = useState(false);

  const role = user?.role || null;

  const login = useCallback(async (arg1, arg2) => {
    // Supports login(userObj, jwtToken) or login({ email, password })
    if (typeof arg2 === 'string') {
      saveSession(arg1, arg2);
      setUser(arg1);
      setToken(arg2);
      return arg1;
    }

    setLoading(true);
    try {
      const data = await api.login(arg1);
      if (!data.user || !data.token) {
        throw new Error('Unexpected authentication response from server.');
      }
      saveSession(data.user, data.token);
      setUser(data.user);
      setToken(data.token);
      return data.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (details) => {
    setLoading(true);
    try {
      await api.register(details);
      const loginData = await api.login({
        email: details.email,
        password: details.password,
      });
      saveSession(loginData.user, loginData.token);
      setUser(loginData.user);
      setToken(loginData.token);
      return loginData.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    setToken('');
  }, []);

  const value = {
    user,
    token,
    role,
    loading,
    isAuthenticated: Boolean(user && token),
    isDoctor: role === 'doctor',
    isPatient: role === 'patient',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
