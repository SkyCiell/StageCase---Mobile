import api from './api';

export const adminService = {
  getConcerts: (params) => api.get('/admin/concerts', { params }),
  getVenues: (params) => api.get('/venues', { params }),
  createConcert: (data) => api.post('/admin/concerts', data),
  updateConcert: (id, data) => api.put(`/admin/concerts/${id}`, data),
  deleteConcert: (id) => api.delete(`/admin/concerts/${id}`),
  createTicketCategory: (data) => api.post('/admin/ticket-categories', data),
};
