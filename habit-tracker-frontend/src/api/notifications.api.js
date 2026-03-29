// INTEGRATION: Simplified API functions to return the payload directly
// now that the Axios interceptor handles response.data.data extraction.
import api from './axios';

export const getNotifPrefs    = ()       => api.get('/notifications/preferences');
export const updateNotifPrefs = (data)   => api.put('/notifications/preferences', data);
export const getNotifLog      = ()       => api.get('/notifications/log');
