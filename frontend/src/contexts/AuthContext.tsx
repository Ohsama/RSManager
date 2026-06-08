import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { api } from '../lib/api';

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: 'owner' | 'manager' | 'technician' | 'cashier';
  email?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
  shopName: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [shopName, setShopName] = useState('Khaled RepairShop');

  useEffect(() => {
    const storedToken = localStorage.getItem('rs_token');
    const storedUser = localStorage.getItem('rs_user');
    
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);

    // Fetch dynamic shop branding
    const fetchShopName = async () => {
      try {
        const { data } = await api.get('/health');
        if (data && data.shop) {
          setShopName(data.shop);
        }
      } catch (err) {
        console.error('Failed to fetch dynamic shop name branding', err);
      }
    };
    fetchShopName();

    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
    };

    window.addEventListener('auth_expired', handleAuthExpired);
    return () => window.removeEventListener('auth_expired', handleAuthExpired);
  }, []);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('rs_token', newToken);
    localStorage.setItem('rs_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('rs_token');
    localStorage.removeItem('rs_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading, shopName }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
