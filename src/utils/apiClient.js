/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import axios from 'axios';
import { checkClientRateLimit } from './rateLimiter';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
  },
});

apiClient.interceptors.request.use((config) => {
  const method = String(config.method || 'get').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const rl = checkClientRateLimit('api_mutation');
    if (!rl.allowed) {
      return Promise.reject(new Error(rl.message));
    }
  }
  const token = localStorage.getItem('adminToken') || '';
  const headers = { ...(config.headers || {}) };

  if (!headers.Authorization || !String(headers.Authorization).trim()) {
    delete headers.Authorization;
  }

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  config.headers = headers;
  return config;
});

export const getApiErrorMessage = (error, fallback = 'Request failed') => {
  const message = error?.response?.data?.error || error?.response?.data?.message || error?.message;
  return message || fallback;
};

export const apiGet = async (url, config = {}) => {
  const params = { ...(config.params || {}), _t: Date.now() };
  const response = await apiClient.get(url, { ...config, params });
  return response.data;
};

export const apiPost = async (url, data = {}, config = {}) => {
  const response = await apiClient.post(url, data, config);
  return response.data;
};

export const apiDelete = async (url, config = {}) => {
  const response = await apiClient.delete(url, config);
  return response.data;
};