// INTEGRATION: Fixed response interceptor to extract response.data.data automatically
// as per requirement #4 of Axios Instance Requirements. API functions now return the
// payload directly.
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../lib/constants';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach JWT ──────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response interceptor: handle errors globally ──────────────────────────────
api.interceptors.response.use(
  (response) => {
    // Extract data from response.data.data as required
    return response.data?.data;
  },
  (error) => {
    if (!error.response) {
      toast.error('Cannot connect to server. Is backend running?');
      return Promise.reject(error);
    }

    const { status, data } = error.response;

    if (status === 401) {
      // Clear auth and redirect to login
      useAuthStore.getState().logout();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    // Don't auto-toast validation errors (let forms handle them)
    if (status === 422 || status === 400) {
      return Promise.reject(error);
    }

    if (status === 409) {
      toast.error(data?.error?.message || 'Already exists');
      return Promise.reject(error);
    }

    if (status === 404) {
      toast.error(data?.error?.message || 'Not found');
      return Promise.reject(error);
    }

    // Show toast for server errors
    if (status >= 500) {
      toast.error('Something went wrong');
    }

    return Promise.reject(error);
  },
);

export default api;
