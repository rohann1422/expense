import { api } from './api.js';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  onboarding: (payload) => api.post('/auth/onboarding', payload),
  changePassword: (payload) => api.post('/auth/change-password', payload),
  exportData: () => api.get('/auth/export-data', { responseType: 'blob' }),
  deleteAccount: (password) => api.delete('/auth/account', { data: { password } }),
};

export const categoryApi = {
  list: (params) => api.get('/categories', { params }),
  create: (payload) => api.post('/categories', payload),
  update: (id, payload) => api.put(`/categories/${id}`, payload),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const transactionApi = {
  summary: (params) => api.get('/transactions/summary', { params }),
  list: (params) => api.get('/transactions', { params }),
  getOne: (id) => api.get(`/transactions/${id}`),
  create: (payload, isFormData = false) =>
    api.post('/transactions', payload, isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  update: (id, payload, isFormData = false) =>
    api.put(`/transactions/${id}`, payload, isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  remove: (id) => api.delete(`/transactions/${id}`),
};

export const incomeApi = {
  list: (params) => api.get('/income', { params }),
  create: (payload) => api.post('/income', payload),
  update: (id, payload) => api.put(`/income/${id}`, payload),
  remove: (id) => api.delete(`/income/${id}`),
};

export const budgetApi = {
  list: (params) => api.get('/budgets', { params }),
  create: (payload) => api.post('/budgets', payload),
  update: (id, payload) => api.put(`/budgets/${id}`, payload),
  remove: (id) => api.delete(`/budgets/${id}`),
};

export const savingsApi = {
  list: () => api.get('/savings-goals'),
  create: (payload) => api.post('/savings-goals', payload),
  update: (id, payload) => api.put(`/savings-goals/${id}`, payload),
  remove: (id) => api.delete(`/savings-goals/${id}`),
  contribute: (id, payload) => api.post(`/savings-goals/${id}/contributions`, payload),
};

export const recurringApi = {
  list: () => api.get('/recurring'),
  create: (payload) => api.post('/recurring', payload),
  update: (id, payload) => api.put(`/recurring/${id}`, payload),
  remove: (id) => api.delete(`/recurring/${id}`),
  processDue: () => api.post('/recurring/process'),
};

export const insightApi = {
  get: () => api.get('/insights'),
  patterns: () => api.get('/insights/spending-patterns'),
  categoryComparison: (months = 3) => api.get('/insights/category-comparison', { params: { months } }),
  ask: (question) => api.post('/insights/ask', { question }),
};

export const purchaseApi = {
  evaluate: (payload) => api.post('/purchase-assistant/evaluate', payload),
  history: () => api.get('/purchase-assistant/history'),
  getOne: (id) => api.get(`/purchase-assistant/${id}`),
  updateStatus: (id, decisionStatus) => api.patch(`/purchase-assistant/${id}/status`, { decisionStatus }),
  remove: (id) => api.delete(`/purchase-assistant/${id}`),
};

export const analyticsApi = {
  monthly: (params) => api.get('/analytics/monthly', { params }),
  yearly: (params) => api.get('/analytics/yearly', { params }),
  category: (params) => api.get('/analytics/category', { params }),
  incomeExpense: (params) => api.get('/analytics/income-expense', { params }),
  calendar: (params) => api.get('/analytics/calendar', { params }),
};

export const reportApi = {
  exportCsv: (params) => api.get('/reports/export/csv', { params, responseType: 'blob' }),
  exportExcel: (params) => api.get('/reports/export/excel', { params, responseType: 'blob' }),
  exportPdf: (params) => api.get('/reports/export/pdf', { params, responseType: 'blob' }),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export const settingsApi = {
  get: () => api.get('/settings'),
  update: (payload) => api.put('/settings', payload),
};
