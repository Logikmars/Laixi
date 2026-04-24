import axios from 'axios';
const API_URL = (import.meta.env.VITE_API_URL).toString();

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true
})
export default api;

api.interceptors.request.use((config) => {
    config.headers.Authorization = `Bearer ${localStorage.getItem('token')}`
    return config;
})