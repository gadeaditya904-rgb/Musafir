import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const USE_MOCK_DATA =
  String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false';

/**
 * Shared Axios instance prepared for future FastAPI / AWS Lambda integration.
 * Authorization header is injected cleanly from the active auth provider (future Cognito JWT).
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let tokenProvider = () => null;

export function setAuthTokenProvider(fn) {
  tokenProvider = fn;
}

apiClient.interceptors.request.use((config) => {
  const token = tokenProvider?.();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error?.response?.data?.detail ||
      error?.response?.data?.message ||
      error?.message ||
      'Unexpected API error';
    const err = new Error(message);
    err.status = error?.response?.status ?? null;
    err.response = error?.response ?? null;
    err.isNetworkError = !error?.response;
    return Promise.reject(err);
  }
);
