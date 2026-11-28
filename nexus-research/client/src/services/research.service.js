import api from './api';
export const researchService = {
  initiate: (q, profile) => api.post('/api/research/initiate', { query: q, profile }).then((r) => r.data.data),
  status: (id) => api.get(`/api/research/status/${id}`).then((r) => r.data.data),
  result: (id) => api.get(`/api/research/result/${id}`).then((r) => r.data.data),
  sessions: (p = {}) => api.get('/api/sessions', { params: p }).then((r) => r.data.data),
  session: (id) => api.get(`/api/sessions/${id}`).then((r) => r.data.data),
  remove: (id) => api.delete(`/api/sessions/${id}`).then((r) => r.data),
  verifyDoi: (doi) => api.post('/api/integrity/verify-doi', { doi }).then((r) => r.data.data),
  checkCitation: (d) => api.post('/api/integrity/check-citation', d).then((r) => r.data.data),
};
