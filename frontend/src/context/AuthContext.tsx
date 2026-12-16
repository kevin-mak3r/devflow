import { isDemo, demoUser, demoOrg } from '../services/demo'
import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, Organization } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  currentOrg: Organization | null;
  organizations: Organization[];
  login: (token: string, user: User) => void;
  logout: () => void;
  selectOrganization: (org: Organization) => void;
  refreshOrganizations: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AccountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrgs = async () => {
    try {
      const res = await api.get<Organization[]>('/organizations');
      setOrganizations(res.data);
      if (res.data.length > 0 && !currentOrg) {
        const savedOrgId = localStorage.getItem('devflow_current_org_id');
        const matched = res.data.find(o => o.id === savedOrgId) || res.data[0];
        setCurrentOrg(matched);
      }
    } catch (err) {
      console.error('Error fetching organizations:', err);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('devflow_token');
    const savedUser = localStorage.getItem('devflow_user');

    if (savedToken && savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        if (!parsed?.id) throw new Error("Sesión incompleta");
        setUser(parsed);
        setToken(savedToken);
      } catch {
        logout();
        setIsLoading(false);
        return;
      }
      fetchOrgs().finally(() => setIsLoading(false));
    } else {
      logout();
      setIsLoading(false);
    }
  }, []);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('devflow_token', newToken);
    localStorage.setItem('devflow_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    fetchOrgs();
  };

  const logout = () => {
    localStorage.removeItem('devflow_token');
    localStorage.removeItem('devflow_user');
    localStorage.removeItem('devflow_current_org_id');
    setToken(null);
    setUser(null);
    setCurrentOrg(null);
    setOrganizations([]);
  };

  const selectOrganization = (org: Organization) => {
    localStorage.setItem('devflow_current_org_id', org.id);
    setCurrentOrg(org);
  };

  const refreshOrganizations = async () => {
    await fetchOrgs();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        currentOrg,
        organizations,
        login,
        logout,
        selectOrganization,
        refreshOrganizations,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  if (!isDemo) return <AccountProvider>{children}</AccountProvider>
  return <AuthContext.Provider value={{
    user: demoUser, token: null, currentOrg: demoOrg, organizations: [demoOrg], isLoading: false,
    login: () => {}, logout: () => window.location.assign("/login"),
    selectOrganization: () => {}, refreshOrganizations: async () => {}
  }}>{children}</AuthContext.Provider>
}
