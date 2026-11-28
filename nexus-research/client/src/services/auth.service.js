import api from './api';
export const authService = {
  register: (d) => api.post('/api/auth/register', d).then((r) => r.data.data),
  login: (d) => api.post('/api/auth/login', d).then((r) => r.data.data),
  me: () => api.get('/api/auth/me').then((r) => r.data.data),
  logout: () => api.post('/api/auth/logout', { refreshToken: localStorage.getItem('nexus_refresh') }).then((r) => r.data),
};
