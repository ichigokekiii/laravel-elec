import axios from 'axios';

// one axios instance for the whole app. the token is added to every request
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api',
    headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// AuthContext sets this, so a 401 can log the user out
let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
    onUnauthorized = handler;
}

api.interceptors.response.use(
    (response) => response,
    (error) => {
        // only a 401 for the token we still hold. an old request must not end a new login
        const sentToken = error.config?.headers?.Authorization;
        const currentToken = localStorage.getItem('token');
        if (error.response?.status === 401 && onUnauthorized && sentToken === `Bearer ${currentToken}`) {
            onUnauthorized();
        }
        return Promise.reject(error);
    },
);

// laravel 422 errors as { field: [messages] }. anything else gives {}
export function apiErrors(error) {
    if (error.response?.status === 422) {
        return error.response.data.errors ?? {};
    }
    return {};
}

export default api;
