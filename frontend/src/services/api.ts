import { createDemo, isDemo } from './demo'
import axios from 'axios';

const API_BASE_URL = isDemo ? undefined : import.meta.env.VITE_API_URL || 'http://localhost:5248/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  ...(isDemo ? { adapter: createDemo() } : {}),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para inyectar token de autenticación
api.interceptors.request.use((config) => {
  if (isDemo) {
    // Per-request overrides must never turn a demo operation into an HTTP request.
    config.adapter = api.defaults.adapter
    delete config.headers.Authorization
    return config
  }
  const token = localStorage.getItem('devflow_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejo de expiración de sesión
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!isDemo && error.response?.status === 401) {
      localStorage.removeItem('devflow_token');
      localStorage.removeItem('devflow_user');
      localStorage.removeItem('devflow_current_org_id');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
