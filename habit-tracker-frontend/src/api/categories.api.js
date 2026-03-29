// INTEGRATION: Simplified API functions to return the payload directly
// now that the Axios interceptor handles response.data.data extraction.
import api from './axios';

export const getCategories  = ()        => api.get('/categories');
export const getCategory    = (id)      => api.get(`/categories/${id}`);
export const createCategory = (data)    => api.post('/categories', data);
export const updateCategory = (id, data)=> api.put(`/categories/${id}`, data);
export const deleteCategory = (id)      => api.delete(`/categories/${id}`);
