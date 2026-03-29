// INTEGRATION: Simplified API functions to return the payload directly
// now that the Axios interceptor handles response.data.data extraction.
import api from './axios';

export const getAllStreaks   = ()        => api.get('/streaks');
export const getHabitStreak = (habitId) => api.get(`/streaks/${habitId}`);
export const recalcStreak   = (habitId) => api.post(`/streaks/recalculate/${habitId}`);
