import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

export interface UserType {
  id: string;
  username: string;
  email: string;
  avatar: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  bio: string;
  skills: string[];
  timezone: string;
  role: 'user' | 'admin';
}

interface AuthContextType {
  user: UserType | null;
  token: string | null;
  loading: boolean;
  login: (token: string, refreshToken: string, user: UserType) => void;
  logout: () => void;
  updateUser: (updatedFields: Partial<UserType>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserType | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('syncspace-token'));
  const [loading, setLoading] = useState(true);

  // Set Axios headers on token change
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('syncspace-token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('syncspace-token');
    }
  }, [token]);

  // Load user details on startup
  useEffect(() => {
    const initAuth = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get('/api/users/me');
        setUser({
          id: res.data._id,
          username: res.data.username,
          email: res.data.email,
          avatar: res.data.avatar,
          status: res.data.status,
          bio: res.data.bio,
          skills: res.data.skills,
          timezone: res.data.timezone,
          role: res.data.role,
        });
      } catch (err) {
        console.error('Failed to load user session', err);
        // Token might be expired
        logout();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, [token]);

  // Response interceptor to handle expired tokens
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          const refToken = localStorage.getItem('syncspace-refresh-token');
          if (refToken) {
            try {
              const res = await axios.post('/api/auth/refresh-token', { refreshToken: refToken });
              const { accessToken, refreshToken } = res.data;
              setToken(accessToken);
              localStorage.setItem('syncspace-refresh-token', refreshToken);
              originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;
              return axios(originalRequest);
            } catch (refErr) {
              logout();
              return Promise.reject(refErr);
            }
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = (accessToken: string, refreshToken: string, userData: UserType) => {
    setToken(accessToken);
    localStorage.setItem('syncspace-refresh-token', refreshToken);
    setUser(userData);
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem('syncspace-refresh-token');
    setUser(null);
  };

  const updateUser = (updatedFields: Partial<UserType>) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : null));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
export default AuthContext;
