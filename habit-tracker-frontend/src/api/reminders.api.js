// INTEGRATION: Simplified API functions to return the payload directly
// now that the Axios interceptor handles response.data.data extraction.
import api from './axios';

export const getReminders    = ()         => api.get('/reminders');
export const createReminder  = (data)     => api.post('/reminders', data);
export const updateReminder  = (id, data) => api.put(`/reminders/${id}`, data);
export const deleteReminder  = (id)       => api.delete(`/reminders/${id}`);
export const toggleReminder  = (id)       => api.put(`/reminders/${id}/toggle`);
