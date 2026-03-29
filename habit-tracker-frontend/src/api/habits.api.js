// INTEGRATION: Simplified API functions to return the payload directly
// now that the Axios interceptor handles response.data.data extraction.
import api from './axios';

export const getTodayHabits = () => api.get('/habits/today');
export const getHabits = (params) => api.get('/habits', { params });
export const getHabit = (id) => api.get(`/habits/${id}`);
export const createHabit = async (data) => {
    console.log('Creating habit with data:', JSON.stringify(data, null, 2));
    const response = await api.post('/habits', data);
    return response;
};
export const updateHabit = (id, data) => api.put(`/habits/${id}`, data);
export const deleteHabit = (id) => api.delete(`/habits/${id}`);
export const togglePause = (id) => api.put(`/habits/${id}/pause`);
