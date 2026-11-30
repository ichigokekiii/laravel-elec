import api from './axios';

// one function per auth endpoint. each returns the json body

export async function loginUser(form) {
    const response = await api.post('/login', form);
    return response.data;
}

export async function registerUser(form) {
    const response = await api.post('/register', form);
    return response.data;
}

export async function logoutUser() {
    const response = await api.post('/logout');
    return response.data;
}

export async function fetchUser() {
    const response = await api.get('/user');
    return response.data;
}

export async function updateProfile(form) {
    const response = await api.patch('/profile', form);
    return response.data;
}

export async function updatePassword(form) {
    const response = await api.put('/password', form);
    return response.data;
}

export async function sendResetLink(form) {
    const response = await api.post('/forgot-password', form);
    return response.data;
}

export async function resetPassword(form) {
    const response = await api.post('/reset-password', form);
    return response.data;
}

export async function confirmPassword(form) {
    const response = await api.post('/confirm-password', form);
    return response.data;
}

export async function sendVerificationEmail() {
    const response = await api.post('/email/verification-notification');
    return response.data;
}

// the link is signed for the api url, so send the query string exactly as it came
export async function verifyEmail(id, hash, search) {
    const response = await api.get(`/verify-email/${id}/${hash}${search}`);
    return response.data;
}
