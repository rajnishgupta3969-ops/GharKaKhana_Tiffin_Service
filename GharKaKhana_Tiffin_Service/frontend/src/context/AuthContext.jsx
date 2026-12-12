import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setAddresses(data.addresses || []);
    } catch {
      setUser(null);
      setAddresses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    setUser(data.user);
    await refreshMe();
    return data.user;
  };

  const adminLogin = async (email, password) => {
    const data = await api.post('/auth/admin-login', { email, password });
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    setUser(data.user);
    await refreshMe();
    return data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout', {});
    setUser(null);
    setAddresses([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        addresses,
        loading,
        isAdmin: user?.role === 'ADMIN',
        refreshMe,
        login,
        adminLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
