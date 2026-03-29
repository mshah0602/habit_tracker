// INTEGRATION: Simplified API functions to return the payload directly
// now that the Axios interceptor handles response.data.data extraction.
import api from './axios';

export const login    = (data)  => api.post('/auth/login', data);
export const register = (data)  => api.post('/auth/register', data);
export const getMe    = ()      => api.get('/auth/me');
export const updateMe = (data)  => api.put('/auth/me', data);
export const changePassword = (data) => api.put('/auth/me/password', data);
export const logout   = ()      => api.post('/auth/logout').catch(() => {});
