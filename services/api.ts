import axios from 'axios';

// ✅ Determine backend base URL automatically
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname.includes('onrender.com')
    ? `${window.location.origin.replace('frontend', 'backend')}/api`
    : 'http://localhost:5000/api');

// ✅ Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// ✅ Attach token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Handle 401 errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default api;
