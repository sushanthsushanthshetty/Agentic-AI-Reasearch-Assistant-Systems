import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
});

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('nexus_access');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

let refreshing = null;

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const orig = err.config;
    const url = orig?.url || '';
    const isAuthRequest = url.includes('/api/auth/login') ||
                          url.includes('/api/auth/register') ||
                          url.includes('/api/auth/refresh');

    const refreshToken = localStorage.getItem('nexus_refresh');

    if (err.response && err.response.status === 401 && !orig._retry && !isAuthRequest && refreshToken) {
      orig._retry = true;
      try {
        if (!refreshing) {
          refreshing = axios
            .post(`${api.defaults.baseURL}/api/auth/refresh`, { refreshToken })
            .finally(() => {
              refreshing = null;
            });
        }
        const res = await refreshing;
        const token = res.data.data.accessToken;
        const newRefreshToken = res.data.data.refreshToken;
        localStorage.setItem('nexus_access', token);
        if (newRefreshToken) {
          localStorage.setItem('nexus_refresh', newRefreshToken);
        }
        orig.headers.Authorization = `Bearer ${token}`;
        return api(orig);
      } catch (e) {
        localStorage.removeItem('nexus_access');
        localStorage.removeItem('nexus_refresh');
        if (window.location.pathname !== '/auth') {
          window.location.href = '/auth';
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
