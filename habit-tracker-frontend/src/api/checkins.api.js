import api from './axios';

export const checkIn = (data) => api.post('/checkins', {
  habit_id: data.habitId,
  checked_date: data.date,
  status: data.status,
  ...(data.note && { note: data.note }),
});

export const updateCheckin = (id, data) => api.put(`/checkins/${id}`, data);
export const deleteCheckin = (id) => api.delete(`/checkins/${id}`);
export const getCalendarData = (habitId, year, month) =>
  api.get(`/checkins/calendar/${habitId}`, { params: { year, month } });
export const getCheckinHistory = (habitId, params) =>
  api.get(`/checkins/habit/${habitId}`, { params });