import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

/* ==========================
   Axios Instance
============================= */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' }
});

/* ==========================
   Token Injection
============================= */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ==========================
   Helper Header
============================= */
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return { Authorization: token ? `Bearer ${token}` : '' };
};

/* ==========================
   AUTH API
============================= */
export const authAPI = {
  login: async (loginData) => {
    return await api.post('/auth/login', loginData);
  },

  register: async (userData) => {
    return await api.post('/auth/register', userData);
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

/* ==========================
   CLASSES API
============================= */
export const classesAPI = {
  getAll: async () => {
    return (await api.get('/classes')).data;
  },
  getById: async (id) => {
    return (await api.get(`/classes/${id}`)).data;
  },
  getStudents: async (id) => {
    return (await api.get(`/classes/${id}/students`)).data;
  }
};

/* ==========================
   ATTENDANCE API
============================= */
export const attendanceAPI = {
  submit: async (data) => {
    return (await api.post('/attendance', data)).data;
  },
  getByClass: async (classId, date) => {
    return (await api.get(`/attendance/${classId}`, { params: { date } })).data;
  },
  exportExcel: async (classId) => {
    return (await api.get(`/attendance/export/excel/${classId}`, { responseType: 'blob' })).data;
  },
  exportPDF: async (classId) => {
    return (await api.get(`/attendance/export/pdf/${classId}`, { responseType: 'blob' })).data;
  }
};

/* ==========================
   ACTIVITIES API
============================= */
export const activitiesAPI = {
  getAll: async () => (await api.get('/activities')).data,
  getById: async (id) => (await api.get(`/activities/${id}`)).data,
  create: async (data) => (await api.post('/activities', data)).data,
  update: async (id, data) => (await api.put(`/activities/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/activities/${id}`)).data,
  getByStudent: async (id) => (await api.get(`/activities/student/${id}`)).data,
  getByClass: async (id) => (await api.get(`/activities/class/${id}`)).data,
  register: async (id) => (await api.post(`/activities/${id}/register`)).data,
  unregister: async (id) => (await api.delete(`/activities/${id}/unregister`)).data
};

/* ==========================
   SURVEYS API
============================= */
export const surveysAPI = {
  getAll: async () => (await api.get('/surveys')).data,
  submit: async (data) => (await api.post('/surveys/submit', data)).data,
  getStats: async (id) => (await api.get(`/surveys/stats/${id}`)).data
};

/* ==========================
   GRADES API
============================= */
export const gradesAPI = {
  getByStudent: async (id) => (await api.get(`/grades/student/${id}`)).data,
  getByClass: async (id) => (await api.get(`/grades/class/${id}`)).data,
  submit: async (data) => (await api.post('/grades', data)).data
};

/* ==========================
   USERS API
============================= */
export const usersAPI = {
  getProfile: async () => (await api.get('/users/profile')).data,
  updateProfile: async (data) => (await api.put('/users/profile', data)).data,
  getAll: async () => (await api.get('/users')).data
};

/* ==========================
   Error Interceptor
============================= */
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default {
  auth: authAPI,
  classes: classesAPI,
  attendance: attendanceAPI,
  activities: activitiesAPI,
  surveys: surveysAPI,
  grades: gradesAPI,
  users: usersAPI
};
