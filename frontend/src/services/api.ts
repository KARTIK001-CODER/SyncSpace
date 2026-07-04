import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('syncspace-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refToken = localStorage.getItem('syncspace-refresh-token');
      if (refToken) {
        try {
          const res = await axios.post('/api/auth/refresh-token', { refreshToken: refToken });
          const { accessToken, refreshToken } = res.data;
          localStorage.setItem('syncspace-token', accessToken);
          localStorage.setItem('syncspace-refresh-token', refreshToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('syncspace-token');
          localStorage.removeItem('syncspace-refresh-token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const authApi = {
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  register: (data: FormData) => api.post('/auth/register', data),
  refreshToken: (data: { refreshToken: string }) => api.post('/auth/refresh-token', data),
  forgotPassword: (data: { email: string }) => api.post('/auth/forgot-password', data),
  resetPassword: (data: { token: string; password: string }) => api.post('/auth/reset-password', data),
};

// Users
export const userApi = {
  getMe: () => api.get('/users/me'),
  updateProfile: (data: FormData) => api.put('/users/profile', data),
  search: (query: string) => api.get('/users/search', { params: { query } }),
};

// Workspaces
export const workspaceApi = {
  list: () => api.get('/workspaces'),
  create: (data: { name: string; description?: string }) => api.post('/workspaces', data),
  getDetails: (id: string) => api.get(`/workspaces/${id}`),
  update: (id: string, data: { name?: string; description?: string }) => api.put(`/workspaces/${id}`, data),
  delete: (id: string) => api.delete(`/workspaces/${id}`),
  invite: (id: string, data: { email: string }) => api.post(`/workspaces/${id}/invite`, data),
  getInvitation: (token: string) => api.get(`/workspaces/invitations/${token}`),
  acceptInvitation: (token: string) => api.post(`/workspaces/invitations/${token}/accept`),
  getDashboard: (id: string) => api.get(`/workspaces/${id}/dashboard`),
};

// Channels
export const channelApi = {
  list: (workspaceId: string) => api.get(`/channels/workspace/${workspaceId}`),
  create: (workspaceId: string, data: { name: string; description?: string; type?: string }) => api.post(`/channels/workspace/${workspaceId}`, data),
  update: (id: string, data: { name?: string; description?: string; type?: string }) => api.put(`/channels/${id}`, data),
  delete: (id: string) => api.delete(`/channels/${id}`),
};

// Messages
export const messageApi = {
  getByChannel: (channelId: string, params?: { limit?: number; before?: string }) => api.get(`/messages/channel/${channelId}`, { params }),
  create: (channelId: string, data: FormData) => api.post(`/messages/channel/${channelId}`, data),
  edit: (id: string, data: { content: string }) => api.put(`/messages/${id}`, data),
  delete: (id: string) => api.delete(`/messages/${id}`),
  react: (id: string, data: { emoji: string }) => api.post(`/messages/${id}/react`, data),
  pin: (id: string) => api.post(`/messages/${id}/pin`),
  getThreads: (id: string) => api.get(`/messages/${id}/threads`),
  createThread: (id: string, data: FormData) => api.post(`/messages/${id}/threads`, data),
  createCodeRoomMessage: (roomId: string, data: { content: string }) => api.post(`/messages/coderoom/${roomId}`, data),
};

// Direct Messages
export const dmApi = {
  getConversations: () => api.get('/direct-messages/conversations'),
  getByUser: (userId: string, params?: { limit?: number; before?: string }) => api.get(`/direct-messages/user/${userId}`, { params }),
  send: (userId: string, data: FormData) => api.post(`/direct-messages/user/${userId}`, data),
  edit: (id: string, data: { content: string }) => api.put(`/direct-messages/${id}`, data),
  delete: (id: string) => api.delete(`/direct-messages/${id}`),
};

// Code Rooms
export const codeRoomApi = {
  list: (workspaceId: string) => api.get(`/coderooms/workspace/${workspaceId}`),
  create: (workspaceId: string, data: { name: string; description?: string; language?: string; code?: string }) => api.post(`/coderooms/workspace/${workspaceId}`, data),
  getDetails: (id: string) => api.get(`/coderooms/${id}`),
  update: (id: string, data: { name?: string; description?: string; code?: string; language?: string }) => api.put(`/coderooms/${id}`, data),
  delete: (id: string) => api.delete(`/coderooms/${id}`),
};

// Tasks
export const taskApi = {
  list: (workspaceId: string) => api.get(`/tasks/workspace/${workspaceId}`),
  create: (workspaceId: string, data: { title: string; description?: string; assignee?: string; dueDate?: string; status?: string }) => api.post(`/tasks/workspace/${workspaceId}`, data),
  update: (id: string, data: { title?: string; description?: string; assignee?: string; dueDate?: string; status?: string }) => api.put(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

// Notifications
export const notificationApi = {
  list: () => api.get('/notifications'),
  markAllRead: () => api.post('/notifications/read-all'),
};

// Search
export const searchApi = {
  global: (params: { query: string; workspaceId: string; type?: string; authorId?: string }) => api.get('/search', { params }),
};

// Files
export const fileApi = {
  upload: (data: FormData) => api.post('/files/upload', data),
  listByWorkspace: (workspaceId: string) => api.get(`/files/workspace/${workspaceId}`),
  delete: (id: string) => api.delete(`/files/${id}`),
};

// Admin
export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getWorkspaces: () => api.get('/admin/workspaces'),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
};
